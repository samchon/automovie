import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanBodyCorrectiveTemplate } from "../../body-correctives/IHumanBodyCorrectiveTemplate";
import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Reduce a skin's correctives to what the template does not tell.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the binding cannot be restored losslessly.
 */
export function storeHumanSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
): IHumanStoredSkinCorrectives {
  const { network, joints, swings, turns, moved, corners, shares, reflection } =
    correctives;
  const template: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  if (!sameCorrectiveNetwork(network, template.network))
    throw new Error("A stored skin needs the package's corrective network.");
  if (
    corners.length !== 3 * moved.length ||
    shares.length !== corners.length ||
    (reflection !== undefined &&
      (reflection.corners.length !== corners.length ||
        reflection.shares.length !== corners.length))
  )
    throw new Error("Prepared skin correctives do not match the body.");
  // Open-addressed integer hash table over template triangle triples (c0, c1, c2)
  // so moved-vertex lookup allocates zero strings or Map entries.
  const tIdx: readonly number[] = template.indices;
  const triCount: number = (tIdx.length / 3) | 0;
  let cap: number = 16;
  while (cap < triCount * 2) cap <<= 1;
  const mask: number = cap - 1;
  const slots: Int32Array = new Int32Array(cap).fill(-1);
  for (let t: number = 0; t < triCount; ++t) {
    const o: number = 3 * t;
    const c0: number = tIdx[o]!;
    const c1: number = tIdx[o + 1]!;
    const c2: number = tIdx[o + 2]!;
    let s: number =
      (Math.imul(c0, 73856093) ^
        Math.imul(c1, 19349663) ^
        Math.imul(c2, 83492791)) &
      mask;
    for (;;) {
      const existing: number = slots[s]!;
      if (existing === -1) {
        slots[s] = t;
        break;
      }
      const eo: number = 3 * existing;
      if (tIdx[eo] === c0 && tIdx[eo + 1] === c1 && tIdx[eo + 2] === c2) {
        slots[s] = t;
        break;
      }
      s = (s + 1) & mask;
    }
  }
  const movedBits: Uint8Array = new Uint8Array(Math.ceil(vertexCount / 8));
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount ||
        (i > 0 && v <= moved[i - 1]!))
      throw new Error("Prepared skin correctives do not match the body.");
    movedBits[v >> 3] = movedBits[v >> 3]! | (1 << (v & 7));
  }
  const own = reduce({ corners, shares });
  const other = reflection === undefined ? undefined : reduce(reflection);
  // A moved vertex takes something from the template, by itself or by its
  // reflection.
  for (let i: number = 0; i < moved.length; ++i)
    if (own.totals[i] === 0 && !other?.totals[i])
      throw new Error("Prepared skin correctives leave the template.");
  return {
    joints,
    swings,
    turns,
    movedBits,
    triangles: own.triangles,
    cornerShares: own.cornerShares,
    ...(other === undefined
      ? {}
      : { reflectedTriangles: other.triangles, reflectedShares: other.cornerShares }),
  };

  /** Places on the template as triangles and whole shares. */
  function reduce({ corners, shares }: IAutoMovieMeshSkinCorrectives.IPlaces): {
    triangles: Uint16Array; cornerShares: Uint16Array; totals: Uint16Array;
  } {
    const count: number = corners.length / 3;
    const triangles: Uint16Array = new Uint16Array(count);
    const cornerShares: Uint16Array = new Uint16Array(3 * count);
    const totals: Uint16Array = new Uint16Array(count);
    for (let i: number = 0; i < count; ++i) {
      const cOff: number = 3 * i;
      const c0: number = corners[cOff]!;
      const c1: number = corners[cOff + 1]!;
      const c2: number = corners[cOff + 2]!;
      let s: number =
        (Math.imul(c0, 73856093) ^
          Math.imul(c1, 19349663) ^
          Math.imul(c2, 83492791)) &
        mask;
      let triangle: number = -1;
      for (;;) {
        const existing: number = slots[s]!;
        if (existing === -1) break;
        const eo: number = 3 * existing;
        if (tIdx[eo] === c0 && tIdx[eo + 1] === c1 && tIdx[eo + 2] === c2) {
          triangle = existing;
          break;
        }
        s = (s + 1) & mask;
      }
      if (triangle === -1)
        throw new Error("A moved vertex lies on no triangle of the template.");
      triangles[i] = triangle;
      let total: number = 0;
      for (let k: number = cOff; k < cOff + 3; ++k) {
        const share: number = shares[k]!;
        const units: number = Math.round(65_535 * share);
        if (share < 0 || share > 1 || Math.fround(units / 65_535) !== share)
          throw new Error("A corrective share is not at storage precision.");
        cornerShares[k] = units;
        total += units;
      }
      if (total > 65_535)
        throw new Error("Prepared skin correctives leave the template.");
      totals[i] = total;
    }
    return { triangles, cornerShares, totals };
  }
}

function sameArray(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

function sameSparse(
  a: IAutoMovieMeshSkinCorrectives.INetwork["hidden"],
  b: IAutoMovieMeshSkinCorrectives.INetwork["hidden"],
): boolean {
  return (
    sameArray(a.starts, b.starts) &&
    sameArray(a.columns, b.columns) &&
    sameArray(a.values, b.values)
  );
}

function sameCorrectiveNetwork(
  a: IAutoMovieMeshSkinCorrectives.INetwork,
  b: IAutoMovieMeshSkinCorrectives.INetwork,
): boolean {
  if (a === b) return true;
  return (
    a.vertices === b.vertices &&
    sameSparse(a.hidden, b.hidden) &&
    sameSparse(a.output, b.output) &&
    sameSparse(a.blend, b.blend)
  );
}
