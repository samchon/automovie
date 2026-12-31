import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { prepareLoftGraph } from "./prepareLoftGraph";

type Point = Readonly<AutoMovieVector3Tuple>;
interface ILanding {
  readonly point: Point;
  readonly landed: boolean;
}

/** Start close to the unresolved projection and stay inside each incident edge. */
const SHARES: readonly number[] = [1 / 8, 1 / 4, 1 / 2, 3 / 4];

/**
 * Find a nearby projection when the nearest sheet changes along the normal.
 * At a junction, the normal step may alternate between two sheets without
 * reaching either. Sample along the edges of the same fan, starting at the
 * smallest fraction. Return only a landing on the joined skin.
 */
export function landFromLoftEdges<Landing extends ILanding>(
  id: number, graph: Pick<ReturnType<typeof prepareLoftGraph>, "starts" | "incident">,
  indices: Uint32Array, positions: Float64Array, land: (id: number, from: Point) => Landing,
): Landing | undefined {
  const near = new Set<number>();
  for (let i = graph.starts[id]!; i < graph.starts[id + 1]!; ++i) {
    const face = graph.incident[i]!;
    for (let k = face; k < face + 3; ++k) if (indices[k] !== id) near.add(indices[k]!);
  }
  const x = positions[3 * id]!, y = positions[3 * id + 1]!, z = positions[3 * id + 2]!;
  for (const share of SHARES) {
    let best: Landing | undefined;
    let least: number = Infinity;
    for (const other of near) {
      const p = 3 * other;
      const at = land(id, [
        x + share * (positions[p]! - x),
        y + share * (positions[p + 1]! - y),
        z + share * (positions[p + 2]! - z),
      ]);
      if (!at.landed) continue;
      const a = at.point[0] - x, b = at.point[1] - y, c = at.point[2] - z;
      const squared = a * a + b * b + c * c;
      if (squared < least) {
        best = at;
        least = squared;
      }
    }
    if (best) return best;
  }
  return undefined;
}
