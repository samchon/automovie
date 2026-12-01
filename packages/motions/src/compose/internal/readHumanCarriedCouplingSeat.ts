import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import { humanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";
import { humanCarriedCouplingPoseRegion } from "./humanCarriedCouplingPoseRegion";
import { humanCarriedCouplingPoseStood } from "./humanCarriedCouplingPoseStood";
import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { humanCarriedCouplingSeatReach } from "./humanCarriedCouplingSeatReach";
import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";

/*
 * The key pose placed on the first bearer's locked hands.
 * Parameter bearer: The first bearer.
 * Parameter borne: The borne body.
 * Parameter row: The carry's row, whose resting regions are not read.
 * Parameter seats: The first bearer's locks.
 * Parameter elbow: The elbow's carrying flexion, degrees.
 * Returns: The placement, the borne bones at the origin and the upright
 * bearer's bones.
 */
export function readHumanCarriedCouplingSeat(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  seats: readonly IHumanCarriedCouplingSeatSeat[],
  elbow: number,
): IHumanCarriedCouplingFitRead {
  const keyed: IAutoMovieMotionHumanPosture = humanCarriedCouplingPoseKey(
    row,
    row.legs,
  );
  const mine = poseBones(borne, resolveHumanPosture(borne, keyed).pose);
  const theirs = humanCarriedCouplingPoseStood(bearer, {
    incline: 0,
    depth: 0,
  });
  const shift: IAutoMovieVector3 = humanCarriedCouplingSeatMean(
    seats.map(
      (seat: IHumanCarriedCouplingSeatSeat): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(
          humanCarriedCouplingSeatReach(bearer, seat.hand, elbow),
          humanCarriedCouplingPoseRegion(borne, mine, seat.at),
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
}

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
