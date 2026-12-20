/**
 * A clothoid piece's start: ground covered in the row, metres, place on X and
 * Z, metres, and travel angle, radians.
 */
export interface IMotionTrajectoryPathPiece {
  ground: number;
  x: number;
  z: number;
  angle: number;
}
