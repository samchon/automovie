import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A heading's level unit vector to one side, world.
 *
 * @param yaw The heading, degrees about +Y.
 * @param side The side.
 * @returns The unit vector.
 */
export function crutchSitKitLateral(
  yaw: number,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const r: number = (yaw * Math.PI) / 180;
  const sign: number = side === "left" ? 1 : -1;
  return { x: sign * Math.cos(r), y: 0, z: -sign * Math.sin(r) };
}
