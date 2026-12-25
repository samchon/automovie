import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { splitHumanOpeningRim } from "./splitHumanOpeningRim";
import { traceHumanOpeningRim } from "./traceHumanOpeningRim";

/**
 * Identify the two lips by the boundary of the mouth.
 *
 * The rim of the lining on the skin splits at the lateral ends, and the path under the higher skin is
 * the upper lip. Closed lips touch along their whole rims, so the heights of the rims themselves do
 * not tell the two apart.
 * Both lips touch a single corner, which takes the upper label by convention.
 * The motion there is shared.
 *
 * @param indices The skin's triangles.
 * @param coordinates The owner, station and phase of each vertex.
 * @param owners The surface owners' names.
 * @param positions Vertex positions.
 * @param notes Takes an entry for a rim that has no two paths. Every vertex is 0 then.
 * @returns +1 above, -1 below and 0 elsewhere, per vertex.
 */
export function readHumanMouthRimSides(
  indices: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  owners: readonly string[],
  positions: ArrayLike<number>,
  notes?: IAutoMovieConstructionDiagnostic[],
): Int8Array {
  const sides: Int8Array = new Int8Array(coordinates.length / 3);
  const lining: Uint8Array = Uint8Array.from(owners, (name: string): number =>
    Number(HUMAN_MOUTH_LINING_OWNERS.has(name)),
  );
  if (!lining.includes(1)) return sides;
  const links: Map<number, number[]> = traceHumanOpeningRim(
    indices,
    (v) => lining[coordinates[3 * v]!] === 0,
  );
  if (!links.size) return sides;
  const paths: [number[], number[]] | null = splitHumanOpeningRim(
    positions,
    links,
    [...links.keys()],
  );
  if (!paths) {
    notes?.push({
      node: "mouth",
      contract: "the edge of the mouth forms one loop",
      detail: `The rim of the mouth with its ${links.size} vertices is no single closed loop, so no upper and lower lip can be told apart. The lips are drawn without a seal between them.`,
    });
    return sides;
  }
  const [a, b] = paths.map(rise) as [number, number];
  const [upper, lower] = a >= b ? paths : [paths[1], paths[0]];
  for (const v of lower) sides[v] = -1;
  for (const v of upper) sides[v] = 1;
  return sides;

  /** How high the triangles of the skin along a rim stand over it, summed. */
  function rise(path: readonly number[]): number {
    const own: ReadonlySet<number> = new Set(path);
    let sum: number = 0;
    for (let t: number = 0; t < indices.length; t += 3)
      for (let k: number = 0; k < 3; ++k) {
        const [p, q, r] = [indices[t + k]!, indices[t + (k + 1) % 3]!, indices[t + (k + 2) % 3]!];
        if (!own.has(p) || !own.has(q) || own.has(r) || lining[coordinates[3 * r]!] === 1) continue;
        sum += 2 * positions[3 * r + 1]! - positions[3 * p + 1]! - positions[3 * q + 1]!;
      }
    return sum;
  }
}
