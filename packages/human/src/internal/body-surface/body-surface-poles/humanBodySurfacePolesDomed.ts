import type { AutoMovieHumanBodySurfacePoles } from "../../../generation/AutoMovieHumanBodySurfacePoles";
import "../../../generation/AutoMovieHumanBodySurfaceRead";


/**
 * Normals with the domes' own in place of the faceted mesh's, facing the same
 * way.
 */
export function humanBodySurfacePolesDomed(
  own: Readonly<AutoMovieHumanBodySurfacePoles.DomeNormals>,
  normals: number[],
): number[] {
  if (own.size === 0) return normals;
  const out: number[] = [...normals];
  for (const [v, n] of own) {
    const sign: number =
      n[0] * normals[3 * v]! +
        n[1] * normals[3 * v + 1]! +
        n[2] * normals[3 * v + 2]! <
      0
        ? -1
        : 1;
    for (let k: number = 0; k < 3; k++) out[3 * v + k] = sign * n[k]!;
  }
  return out;
}
