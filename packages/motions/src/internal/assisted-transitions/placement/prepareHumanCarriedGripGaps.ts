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
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import type { IHumanCarriedGripGapsPlantedContact } from "../IHumanCarriedGripGapsPlantedContact";
import { prepareHumanCarriedCouplingPoseRegion } from "./prepareHumanCarriedCouplingPoseRegion";
import { prepareHumanCarriedGripGapsGap } from "../prepareHumanCarriedGripGapsGap";
import { prepareHumanCarriedStraddleGaps } from "../prepareHumanCarriedStraddleGaps";

/**
 * Prepare the fixed palm geometry once for every active hand in the key-pose
 * fit.
 * Returns: Each active hand's gap past its arm on a reading, then the planted
 * contact's two and the straddle's, metres.
 */
export function prepareHumanCarriedGripGaps(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  grips: Grip,
  sides: readonly AutoMovieHumanSide[],
  planted?: IHumanCarriedGripGapsPlantedContact,
): Gaps {
  const hands: readonly Gap[] = sides.map((side: AutoMovieHumanSide): Gap => {
    const left: boolean = side === "left";
    const hold: IAutoMovieMotionHumanCarried.IHold | null = left
      ? row.holds[0]
      : row.holds[1];
    return prepareHand(
      prepareHumanCarriedGripGapsGap(bearer, side, hold?.shape),
      borne.surfaces.regions[(left ? grips[0] : grips[1])!],
      hold?.fingers,
    );
  });
  const heights: Gaps =
    planted === undefined ? none : preparePlanted(borne, planted);
  const knees: Gaps =
    row.straddles === true
      ? prepareHumanCarriedStraddleGaps(bearer, borne)
      : none;
  return (reading: IHumanCarriedCouplingFitRead): number[] => [
    ...hands.map((hand: Gap): number => hand(reading)),
    ...heights(reading),
    ...knees(reading),
  ];
}

/**
 * Prepare one hand's gap past its arm at the borne region it grips.
 */
function prepareHand(
  reach: ReturnType<typeof prepareHumanCarriedGripGapsGap>,
  surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion],
  fingers: IAutoMovieVector3 | undefined,
): Gap {
  const index: number = AutoMovieEngineBoneIndex[surface.bone];
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    surface,
  );
  return ({ fit, mine, theirs }: IHumanCarriedCouplingFitRead): number => {
    const bone: IAutoMovieResolvedBone = mine[index]!;
    const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold = place(bone);
    return reach(theirs, {
      point: fit.place(local.point),
      normal: AutoMovieEngineQuaternion.rotateVector(fit.turn, local.normal),
      ...(fingers === undefined
        ? {}
        : {
            forward: AutoMovieEngineQuaternion.rotateVector(
              fit.turn,
              AutoMovieEngineQuaternion.rotateVector(
                bone.worldRotation,
                fingers,
              ),
            ),
          }),
    });
  };
}

/**
 * Prepare a planted contact's height past its own, above and below.
 */
function preparePlanted(
  borne: IAutoMovieMotionHumanBody,
  planted: IHumanCarriedGripGapsPlantedContact,
): Gaps {
  const region: ReturnType<typeof prepareHumanCarriedCouplingPoseRegion> =
    prepareHumanCarriedCouplingPoseRegion(borne, planted.region);
  const { height } = planted;
  return ({ fit, mine }: IHumanCarriedCouplingFitRead): number[] => {
    const above: number = fit.place(region(mine)).y - height;
    return [above, -above];
  };
}

/** The heights of a reading with no planted contact. */
function none(): number[] {
  return [];
}

type HeldRegion = AutoMovieHumanoidRegion | null;

type Grip = readonly [HeldRegion, HeldRegion];

type Gap = (reading: IHumanCarriedCouplingFitRead) => number;

type Gaps = (reading: IHumanCarriedCouplingFitRead) => number[];
