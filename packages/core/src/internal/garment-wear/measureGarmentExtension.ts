import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import { visitGarmentStrain } from "./visitGarmentStrain";

/**
 * Largest extension per flat metre in any direction, or infinity for a collapsed
 * face.
 *
 * @returns The extension and where the stretched face lies in the flat cloth, as a
 *   refusal names it.
 */
export function measureGarmentExtension(
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  pose: ArrayLike<number>,
): { extension: number; place: string } {
  let extension: number = 0;
  let widest: number = 0;
  const resolved: boolean = visitGarmentStrain(topology, pattern, pose, (face, ratio) => {
    if (ratio - 1 <= extension) return;
    extension = ratio - 1;
    widest = face;
  });
  if (!resolved) return { extension: Infinity, place: "a collapsed face" };
  const corners: number[] = topology.indices.slice(3 * widest, 3 * widest + 3);
  const [x, y] = (["x", "y"] as const).map((axis) =>
    (corners.reduce((sum, v) => sum + topology.flat[v]![axis], 0) / 3).toFixed(3));
  return { extension, place: `"${topology.panels[corners[0]!]}" at (${x}, ${y})` };
}
