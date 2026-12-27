import type {
  IAutoMovieMeshSkin,
  IAutoMovieMeshSweep,
} from "@automovie/interface";

import { readKnotShare } from "./readKnotShare";

/**
 * Bind the vertices of a sweep to the joints stated along its spine.
 *
 * @param shares Share of the spine at each vertex.
 */
export function skinSweep(
  { names, stations }: IAutoMovieMeshSweep.IJoints,
  shares: readonly number[],
): IAutoMovieMeshSkin {
  const knots: number[] = stations.map(({ at }) => at);
  const read = (at: number): (readonly [joint: number, weight: number])[] => {
    const [k, share] = readKnotShare(knots, at);
    const own: readonly number[] = stations[k]!.weights;
    const next: readonly number[] = stations[Math.min(
      k + 1,
      stations.length - 1,
    )]!.weights;
    return own.flatMap((weight, joint) => {
      const mixed: number = weight + (next[joint]! - weight) * share;
      return mixed > 0 ? [[joint, mixed] as const] : [];
    });
  };
  // Every vertex of one ring follows the same joints.
  const rows: Map<number, ReturnType<typeof read>> = new Map();
  for (const at of shares) if (!rows.has(at)) rows.set(at, read(at));
  const influences: number = Math.max(
    1,
    ...[...rows.values()].map((row) => row.length),
  );
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (const at of shares) {
    const row = rows.get(at)!;
    for (let slot: number = 0; slot < influences; ++slot) {
      boneIndices.push(row[slot]?.[0] ?? 0);
      weights.push(row[slot]?.[1] ?? 0);
    }
  }
  return { influences, joints: [...names], boneIndices, weights };
}
