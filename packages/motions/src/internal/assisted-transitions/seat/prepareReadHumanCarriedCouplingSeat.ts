import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IHumanCarriedCouplingFitRead } from "../placement/IHumanCarriedCouplingFitRead";
import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";
import { prepareHumanCarriedCouplingPoseKey } from "../placement/prepareHumanCarriedCouplingPoseKey";
import { prepareHumanCarriedCouplingPoseRegion } from "../placement/prepareHumanCarriedCouplingPoseRegion";
import { prepareHumanCarriedCouplingPoseStood } from "../placement/prepareHumanCarriedCouplingPoseStood";
import { prepareHumanCarriedCouplingSeatReach } from "./prepareHumanCarriedCouplingSeatReach";

/**
 * The key pose placed on the first bearer's locked hands.
 * Parameter bearer: The first bearer.
 * Parameter borne: The borne body.
 * Parameter row: The carry's row, whose resting regions are not read.
 * Returns: The reader, at the first bearer's locks and the elbow's carrying
 * flexion, degrees, of the placement, the borne bones at the origin and the
 * upright bearer's bones.
 */
export function prepareReadHumanCarriedCouplingSeat(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
): (
  seats: readonly IHumanCarriedCouplingSeatSeat[],
  elbow: number,
) => IHumanCarriedCouplingFitRead {
  const mine: IAutoMovieResolvedBones = preparePoseBones(borne)(
    prepareResolveHumanPosture(borne)(
      prepareHumanCarriedCouplingPoseKey(row)(row.legs),
    ).pose,
  );
  const theirs: IAutoMovieResolvedBones = prepareHumanCarriedCouplingPoseStood(
    bearer,
  )({ incline: 0, depth: 0 });
  const reach: ReturnType<typeof prepareHumanCarriedCouplingSeatReach> =
    prepareHumanCarriedCouplingSeatReach(bearer);
  return (
    seats: readonly IHumanCarriedCouplingSeatSeat[],
    elbow: number,
  ): IHumanCarriedCouplingFitRead => {
    const shift: IAutoMovieVector3 = humanCarriedCouplingSeatMean(
      seats.map(
        ({ hand, at }: IHumanCarriedCouplingSeatSeat): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            (hand === "left" ? reach.left : reach.right)(elbow),
            prepareHumanCarriedCouplingPoseRegion(borne, at)(mine),
          ),
      ),
    );
    return {
      fit: {
        stance: { incline: 0, depth: 0 },
        legs: row.legs,
        turn: IDENTITY,
        place: (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(point, shift),
      },
      mine,
      theirs,
    };
  };
}

/**
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
