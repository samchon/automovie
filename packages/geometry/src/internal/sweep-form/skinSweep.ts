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
  const lastStation: number = stations.length - 1;
  // Every vertex of one ring follows the same joints.
  const rows: Map<number, { readonly joints: number[]; readonly weights: number[] }> = new Map();
  let influences: number = 1;
  for (let i: number = 0; i < shares.length; ++i) {
    const at: number = shares[i]!;
    if (rows.has(at)) continue;
    const [k, share] = readKnotShare(knots, at);
    const own: readonly number[] = stations[k]!.weights;
    const next: readonly number[] = stations[k < lastStation ? k + 1 : lastStation]!.weights;
    const rowJoints: number[] = [];
    const rowWeights: number[] = [];
    for (let joint: number = 0; joint < own.length; ++joint) {
      const weight: number = own[joint]!;
      const mixed: number = share === 0 ? weight : weight + (next[joint]! - weight) * share;
      if (mixed > 0) {
        rowJoints.push(joint);
        rowWeights.push(mixed);
      }
    }
    if (rowJoints.length > influences) influences = rowJoints.length;
    rows.set(at, { joints: rowJoints, weights: rowWeights });
  }
  const totalSlots: number = shares.length * influences;
  const boneIndices: number[] = new Array<number>(totalSlots);
  const weights: number[] = new Array<number>(totalSlots);
  let cursor: number = 0;
  for (let i: number = 0; i < shares.length; ++i) {
    const row = rows.get(shares[i]!)!;
    const count: number = row.joints.length;
    for (let slot: number = 0; slot < influences; ++slot) {
      boneIndices[cursor] = slot < count ? row.joints[slot]! : 0;
      weights[cursor] = slot < count ? row.weights[slot]! : 0;
      ++cursor;
    }
  }
  return { influences, joints: [...names], boneIndices, weights };
}
