import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot as dotVector3 } from "../vectors/vector3/dot";

/** The loaded points' torsional moment capacity per unit friction. */
export function readXpbdSupportTwistCapacity(
  levers: readonly IAutoMovieVector3[],
  tangents: readonly IAutoMovieVector3[],
  normals: readonly number[],
): number {
  return levers.reduce(
    (sum: number, lever: IAutoMovieVector3, i: number): number =>
      sum +
      (Math.abs(dotVector3(lever, tangents[0]!)) +
        Math.abs(dotVector3(lever, tangents[1]!))) *
        Math.max(0, normals[i] ?? 0),
    0,
  );
}
