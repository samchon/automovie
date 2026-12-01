import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanCarriedCouplingFitRead } from "./HumanCarriedCouplingFit";
import { humanCarriedCouplingPoseKey, humanCarriedCouplingPoseRegion, humanCarriedCouplingPoseStood } from "./HumanCarriedCouplingPose";

/*
 * The key pose of a hand seat placed on its bearers' locked hands. A hand
 * seat touches neither bearer's trunk: the borne body rests on the bearers'
 * locked arms and hands (US Army MD0001 §2-21, "Each bearer passes one arm
 * under the casualty's back and the other arm under the casualty's thigh";
 * §2-22, "Each bearer grasps his own left wrist with his right hand and grasps
 * the other bearer's right wrist with his left hand. This forms the seat
 * (packsaddle)"), so each borne region a lock
 * closes under lies on the palm that carries it, at the hands' carrying reach
 * before the bearer: the upper arm hanging and the forearm raised by the
 * elbow's carrying flexion. The placement is a translation of the key pose,
 * its own heading kept, that puts those regions on their palms in the least
 * squares; no stance or leg is fitted, and both bearers stand upright.
 */

/*
 * One lock of a bearer's hand under the borne body: the hand, and the borne
 * region it carries.
 */
export interface IHumanCarriedCouplingSeatSeat {
  /** The bearer's hand. */
  hand: AutoMovieHumanSide;

  /** The borne region resting on its palm. */
  at: AutoMovieHumanoidRegion;
}

/*
 * Where a hand carries at, upright at the origin facing +Z: the shoulder's
 * joint, the upper arm hanging straight down, the forearm raised forward by
 * `elbow` degrees from hanging, and the palm's middle half a hand beyond the
 * wrist.
 * Parameter body: The bearer.
 * Parameter side: The hand.
 * Parameter elbow: The elbow's carrying flexion, degrees.
 * Returns: World metres.
 */
export function humanCarriedCouplingSeatReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: number,
): IAutoMovieVector3 {
  const shoulder: IAutoMovieVector3 = humanCarriedCouplingPoseStood(body, {
    incline: 0,
    depth: 0,
  }).get(`${side}UpperArm`)!.worldPosition;
  const rad: number = (elbow * Math.PI) / 180;
  const along: number = body.measure.forearm + body.measure.hand / 2;
  return {
    x: shoulder.x,
    y: shoulder.y - body.measure.upperArm - Math.cos(rad) * along,
    z: shoulder.z + Math.sin(rad) * along,
  };
}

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
  const shift: IAutoMovieVector3 = mean(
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
 * Where a second bearer stands so its locks carry their borne regions:
 * turned to the heading its key gives it about the borne body, and moved so
 * its palms lie on those regions in the least squares.
 * Parameter second: The second bearer.
 * Parameter placed: The borne regions' world points, by lock.
 * Parameter seats: The second bearer's locks.
 * Parameter yaw: Its heading about +Y, degrees.
 * Parameter elbow: The elbow's carrying flexion, degrees.
 * Returns: The rotation and translation that place it upright from the
 * origin facing +Z.
 */
export function humanCarriedCouplingSeatStand(
  second: IAutoMovieMotionHumanBody,
  placed: readonly IAutoMovieVector3[],
  seats: readonly IHumanCarriedCouplingSeatSeat[],
  yaw: number,
  elbow: number,
): { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } {
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
  return {
    rotation,
    position: mean(
      seats.map(
        (seat: IHumanCarriedCouplingSeatSeat, k: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            placed[k]!,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              humanCarriedCouplingSeatReach(second, seat.hand, elbow),
            ),
          ),
      ),
    ),
  };
}

/*
 * The mean of points.
 */
function mean(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  const sum: IAutoMovieVector3 = points.reduce(
    (a: IAutoMovieVector3, b: IAutoMovieVector3) =>
      AutoMovieEngineVector3.add(a, b),
    { x: 0, y: 0, z: 0 },
  );
  return AutoMovieEngineVector3.scale(sum, 1 / Math.max(1, points.length));
}

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
