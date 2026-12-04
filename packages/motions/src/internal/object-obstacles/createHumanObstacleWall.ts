import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place a floor wall footprint with its world height and declared openings. */
export function createHumanObstacleWall(
  subject: string,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  thickness: number,
  height: number,
  apertures: readonly IAutoMovieMotionObstacleAperture[] = [],
): IAutoMovieMotionHumanObstacle {
  const length: number = Math.hypot(to.x - from.x, to.z - from.z);
  if (length <= 0 || thickness <= 0 || height <= 0)
    throw new Error(
      `The wall ${subject} needs two different ends, a positive thickness and a positive height`,
    );
  const half: number = thickness / 2;
  const nx: number = (-(to.z - from.z) / length) * half;
  const nz: number = ((to.x - from.x) / length) * half;
  return {
    subject,
    footprint: [
      { x: from.x + nx, y: 0, z: from.z + nz },
      { x: to.x + nx, y: 0, z: to.z + nz },
      { x: to.x - nx, y: 0, z: to.z - nz },
      { x: from.x - nx, y: 0, z: from.z - nz },
    ],
    bottom: 0,
    top: height,
    ...(apertures.length === 0 ? {} : { apertures }),
  };
}
