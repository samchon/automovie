import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * How many standard deviations over the mean a share `p` of a normal population ends, to about
 * one part in ten million.
 *
 * @reference Wichura 1988, "Algorithm AS 241: The Percentage Points of the Normal
 *   Distribution", Applied Statistics 37, 477-484: the rational functions of PPND7
 */
export function normalQuantile(p: number): number {
  if (!(0 < p && p < 1)) {
    throw new RangeError(
      `normalQuantile: probability share must lie in (0, 1); got ${String(p)}.`,
    );
  }
  const q: number = p - 0.5;
  if (Math.abs(q) <= 0.425) {
    const r: number = 0.180625 - q * q;
    return q *
      (((59.10937472 * r + 159.29113202) * r + 50.434271938) * r + 3.3871327179) /
      (((67.1875636 * r + 78.757757664) * r + 17.895169469) * r + 1);
  }
  const tail: number = Math.sqrt(-AutoMovieGeometryMath.log(Math.min(p, 1 - p)));
  const near: number = tail - 1.6;
  const far: number = tail - 5;
  const z: number = tail <= 5
    ? (((0.17023821103 * near + 1.3067284816) * near + 2.75681539) * near + 1.4234372777) /
      ((0.12021132975 * near + 0.7370016425) * near + 1)
    : (((0.017337203997 * far + 0.42868294337) * far + 3.081226386) * far + 6.657905115) /
      ((0.012258202635 * far + 0.24197894225) * far + 1);
  return q < 0 ? -z : z;
}
