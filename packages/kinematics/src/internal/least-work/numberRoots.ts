import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Number the roots and coordinates of all bodies in one row and list the number of each
 * root. The coordinates of a body follow its root.
 */
export function numberRoots({ bodies }: IAutoMovieResolvedStaging): Int32Array {
  const roots: Int32Array = new Int32Array(bodies.length + 1);
  for (const [body, { rig }] of bodies.entries()) roots[body + 1] = roots[body]! + 1 + rig.coordinates.length;
  return roots;
}
