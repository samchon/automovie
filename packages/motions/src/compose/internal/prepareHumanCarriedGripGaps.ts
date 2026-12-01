import { humanCarriedStraddleGaps } from "./humanCarriedStraddleGaps";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import { humanCarriedCouplingPoseRegion } from "./humanCarriedCouplingPoseRegion";
import type { IHumanCarriedGripGapsPlantedContact } from "./IHumanCarriedGripGapsPlantedContact";
import { humanCarriedGripGapsPrepareGap } from "./humanCarriedGripGapsPrepareGap";

/*
 * Prepare the fixed palm geometry once for every active hand in the key-pose
 * fit.
 */
export function prepareHumanCarriedGripGaps(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  grips: Grip,
  sides: readonly AutoMovieHumanSide[],
  planted?: IHumanCarriedGripGapsPlantedContact,
): Gaps {
  const reach: ((
    bones: IAutoMovieResolvedBones,
    place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
  ) => number)[] = sides.map(
    (
      side: AutoMovieHumanSide,
    ): ((
      bones: IAutoMovieResolvedBones,
      place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
    ) => number) =>
      humanCarriedGripGapsPrepareGap(
        bearer,
        side,
        row.holds[side === "left" ? 0 : 1]?.shape,
      ),
  );

  return (reading: IHumanCarriedCouplingFitRead): number[] => {
    const { fit, mine, theirs }: IHumanCarriedCouplingFitRead = reading;
    const gaps: number[] = sides.map(
      (side: AutoMovieHumanSide, index: number): number => {
        const k: number = side === "left" ? 0 : 1;
        const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
          borne.surfaces.regions[grips[k]!];
        const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
            surface,
            mine[AutoMovieEngineBoneIndex[surface.bone]]!,
          );
        const fingers: IAutoMovieVector3 | undefined = row.holds[k]?.fingers;
        return reach[index]!(theirs, {
          point: fit.place(local.point),
          normal: AutoMovieEngineQuaternion.rotateVector(
            fit.turn,
            local.normal,
          ),
          ...(fingers === undefined
            ? {}
            : {
                forward: AutoMovieEngineQuaternion.rotateVector(
                  fit.turn,
                  AutoMovieEngineQuaternion.rotateVector(
                    mine[AutoMovieEngineBoneIndex[surface.bone]]!.worldRotation,
                    fingers,
                  ),
                ),
              }),
        });
      },
    );
    if (planted !== undefined) {
      const local: IAutoMovieVector3 = humanCarriedCouplingPoseRegion(
        borne,
        mine,
        planted.region,
      );
      const height: number = fit.place(local).y - planted.height;
      gaps.push(height, -height);
    }
    return row.straddles === true
      ? [...gaps, ...humanCarriedStraddleGaps(bearer, borne, reading)]
      : gaps;
  };
}

type HeldRegion = AutoMovieHumanoidRegion | null;

type Grip = readonly [HeldRegion, HeldRegion];

type Gaps = (reading: IHumanCarriedCouplingFitRead) => number[];
