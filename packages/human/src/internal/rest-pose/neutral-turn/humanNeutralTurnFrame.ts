import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanSkeletonMathFromAxisAngle } from "../../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnArc } from "./humanNeutralTurnArc";
import { humanNeutralTurnPerpendicular } from "./humanNeutralTurnPerpendicular";

/**
 * The turn taking one direction and a square side to another pair.
 *
 * @param from The direction to carry.
 * @param side A direction near square to `from`, carried with it.
 * @param to The wanted direction.
 * @param toSide The wanted side, taken square to `to`.
 * @returns The unit quaternion.
 */
export function humanNeutralTurnFrame(
  from: AutoMovieVector3Tuple,
  side: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  toSide: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  const first: AutoMovieQuaternionTuple = humanNeutralTurnArc(from, to);
  const carried: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    humanNeutralTurnPerpendicular(humanSkeletonMathRotate(first, side), to),
  );
  const wanted: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    humanNeutralTurnPerpendicular(toSide, to),
  );
  const angle: number = Math.atan2(
    AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.cross(carried, wanted),
      to,
    ),
    AutoMovieGeometrySolidVector.dot(carried, wanted),
  );
  return humanSkeletonMathMultiply(
    humanSkeletonMathFromAxisAngle(to, (angle * 180) / Math.PI),
    first,
  );
}
