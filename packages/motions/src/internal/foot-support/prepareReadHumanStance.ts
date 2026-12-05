import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanLimbBeneath } from "../reach-placement/prepareHumanLimbBeneath";

/**
 * The posture beneath with the feet it stands on as planted leg goals, for a
 * fit that keeps them: each foot a part beneath closes on its ankle at the
 * second, or the entry plants.
 */
export function prepareReadHumanStance(
  context: IAutoMovieMotionHumanActionContext,
): (t: number) => IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = context.body;
  const read: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const leftPlanted: boolean = context.entry.feet.left.planted;
  const rightPlanted: boolean = context.entry.feet.right.planted;
  const leftBeneath: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, "leftLeg");
  const rightBeneath: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, "rightLeg");
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  return (t: number): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = read(t);
    const bones: IAutoMovieSkeletonPoseResolution.IReading =
      body.poseResolution.read(assemble(posture).pose);
    const left: boolean = leftPlanted || leftBeneath(t) !== undefined;
    const leftLeg: IAutoMovieHumanLimbGoal | undefined = left
      ? goal(
          bones.bone(bones.index("leftFoot")),
          bones.bone(bones.index("leftLowerLeg")),
        )
      : undefined;
    const right: boolean = rightPlanted || rightBeneath(t) !== undefined;
    const rightLeg: IAutoMovieHumanLimbGoal | undefined = right
      ? goal(
          bones.bone(bones.index("rightFoot")),
          bones.bone(bones.index("rightLowerLeg")),
        )
      : undefined;
    return {
      ...posture,
      limbs: {
        ...(leftLeg === undefined ? {} : { leftLeg }),
        ...(rightLeg === undefined ? {} : { rightLeg }),
      },
    };
  };
}

/** A foot planted where it stands, its knee where it bends. */
function goal(
  foot: IAutoMovieResolvedBone,
  knee: IAutoMovieResolvedBone,
): IAutoMovieHumanLimbGoal {
  return {
    point: foot.worldPosition,
    bend: knee.worldPosition,
    rotation: foot.worldRotation,
    planted: true,
  };
}
