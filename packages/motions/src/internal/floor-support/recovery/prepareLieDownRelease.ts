import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareFreeze as gymnasticsFlightPrepareFreeze } from "../../airborne-motion/gymnastics-flight/prepareFreeze";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareFloorEntryBlend } from "../prepareFloorEntryBlend";
import type { ILieDownReleasePrepared } from "./ILieDownReleasePrepared";
import type { LieDownReleaseRelease } from "./LieDownReleaseRelease";
import type { IUnloadedFoot } from "./prepare-lie-down-release/IUnloadedFoot";
import { prepareFoot } from "./prepare-lie-down-release/prepareFoot";

/**
 * The release from a standing entry's first phase into the second
 * (`floorEntry.prepareBetween`): from the frozen posture placed at the
 * first phase's end to the posture placed at the second's. From a seat,
 * unload the feet before extending the legs to the supine posture.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `release`.
 */
export function prepareLieDownRelease(
  prepared: ILieDownReleasePrepared,
): LieDownReleaseRelease {
  const { body, from, to, unloadFeet }: ILieDownReleasePrepared = prepared;
  const freeze: ReturnType<typeof gymnasticsFlightPrepareFreeze> =
    gymnasticsFlightPrepareFreeze(body);
  const entry: ReturnType<typeof freeze> = freeze(from);
  const between: LieDownReleaseRelease = prepareFloorEntryBlend(
    body,
    entry.posture,
    to,
  );
  if (!unloadFeet) return between;

  const end: ReturnType<typeof freeze> = freeze(to);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
  ]);
  const startBones: IAutoMovieResolvedBones = bones(entry.pose);
  const endBones: IAutoMovieResolvedBones = bones(end.pose);
  const left: ReturnType<typeof prepareFoot> = prepareFoot(
    body,
    "left",
    startBones,
    endBones,
    entry.posture,
    end.posture,
  );
  const right: ReturnType<typeof prepareFoot> = prepareFoot(
    body,
    "right",
    startBones,
    endBones,
    entry.posture,
    end.posture,
  );
  return (weight: number): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return entry.posture;
    if (weight >= 1) return end.posture;
    const posture: IAutoMovieMotionHumanPosture = between(weight);
    const leftFoot: IUnloadedFoot = left(weight);
    const rightFoot: IUnloadedFoot = right(weight);
    return {
      ...posture,
      joints: {
        ...posture.joints,
        leftToes: leftFoot.toes,
        rightToes: rightFoot.toes,
      },
      limbs: {
        ...posture.limbs,
        leftLeg: leftFoot.goal,
        rightLeg: rightFoot.goal,
      },
    };
  };
}
