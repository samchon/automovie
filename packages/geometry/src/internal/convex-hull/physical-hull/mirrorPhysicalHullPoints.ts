import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Produce fresh points reflected in the coordinate plane square to an axis.
 *
 * @param points Shape-local points, metres.
 * @param across The axis whose coordinate changes its sign.
 * @returns The reflected points, owned by the caller.
 */
export function mirrorPhysicalHullPoints(
  points: readonly IAutoMovieVector3[],
  across: "x" | "y" | "z" = "x",
): IAutoMovieVector3[] {
  const sx: number = across === "x" ? -1 : 1;
  const sy: number = across === "y" ? -1 : 1;
  const sz: number = across === "z" ? -1 : 1;
  return points.map(
    ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: sx * x,
      y: sy * y,
      z: sz * z,
    }),
  );
}
