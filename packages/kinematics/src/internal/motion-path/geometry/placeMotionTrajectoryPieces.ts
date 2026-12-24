import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { IMotionTrajectoryPathCursor } from "./IMotionTrajectoryPathCursor";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";
import { prepareIntegrateMotionTrajectoryCurve } from "./prepareIntegrateMotionTrajectoryCurve";

const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;

/**
 * Cut a clothoid row into pieces of at most half a radian of heading change
 * and place each piece's start by quadrature from the one before.
 */
export function placeMotionTrajectoryPieces(
  shape: IMotionTrajectoryPathCurve,
  cursor: IMotionTrajectoryPathCursor,
  run: number,
  reverse: boolean,
): IMotionTrajectoryPathPiece[] {
  const steepest: number = Math.max(
    Math.abs(shape.start),
    Math.abs(shape.start + shape.rate * run),
  );
  const count: number = Math.max(1, Math.ceil((steepest * run) / 0.5));
  const h: number = (reverse ? cursor.heading + 180 : cursor.heading) * DEG2RAD;
  const pieces: IMotionTrajectoryPathPiece[] = [
    { ground: 0, x: cursor.x, z: cursor.z, angle: h },
  ];
  const prepareFrom: (
    piece: IMotionTrajectoryPathPiece,
  ) => (ground: number) => IMotionTrajectoryPathPiece =
    prepareIntegrateMotionTrajectoryCurve(shape, h);
  for (let k: number = 1; k < count; k++)
    pieces.push(prepareFrom(pieces[k - 1]!)((run * k) / count));
  return pieces;
}
