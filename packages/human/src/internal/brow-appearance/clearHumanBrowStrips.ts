import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { HUMAN_BROW_STRIP } from "./HUMAN_BROW_STRIP";
import { measureHumanBrowGap } from "./measureHumanBrowGap";

/**
 * Forward lift that keeps the flat cards of a brow out of the curved skin.
 *
 * Ported from `_clearance`, `_card_faces` and `_follow_curvature` in CharBaby's
 * blender/brow_attachment.py at 047e164d (MIT, Copyright (c) 2026 charbaby
 * contributors). Each card keeps 0.05 mm in front of the skin at rest and in
 * five full expressions, whichever diagonal splits it. One lift serves every
 * pose, so a blink moves nothing by itself.
 *
 * @param positions Rest skin.
 * @param indices Skin triangles.
 * @param targets Body shapes, found by the source's expression names.
 * @param place Strip positions on a given skin.
 * @returns Lift of each strip vertex along +X, metres.
 * @throws {Error} If a vertex would need more than the source's 1 mm.
 */
export function clearHumanBrowStrips(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  targets: readonly IAutoMovieMeshMorphTarget[],
  place: (positions: ArrayLike<number>) => ArrayLike<number>,
): Float64Array {
  const rest: ArrayLike<number> = place(positions);
  const lift: Float64Array = new Float64Array(rest.length / 3);
  let low0: number = Infinity;
  let low1: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  for (let i: number = 0; i < rest.length; i += 3) {
    const r0: number = rest[i]!;
    const r1: number = rest[i + 1]!;
    const r2: number = rest[i + 2]!;
    if (r0 - 0.015 < low0) low0 = r0 - 0.015;
    if (r1 - 0.015 < low1) low1 = r1 - 0.015;
    if (r2 - 0.015 < low2) low2 = r2 - 0.015;
    if (r0 + 0.015 > high0) high0 = r0 + 0.015;
    if (r1 + 0.015 > high1) high1 = r1 + 0.015;
    if (r2 + 0.015 > high2) high2 = r2 + 0.015;
  }
  function inside(vertex: number): boolean {
    const v3: number = 3 * vertex;
    const x: number = positions[v3]!;
    if (x < low0 || x > high0) return false;
    const y: number = positions[v3 + 1]!;
    if (y < low1 || y > high1) return false;
    const z: number = positions[v3 + 2]!;
    return z >= low2 && z <= high2;
  }
  const local: number[] = [];
  for (let offset: number = 0; offset < indices.length; offset += 3) {
    const i0: number = indices[offset]!;
    const i1: number = indices[offset + 1]!;
    const i2: number = indices[offset + 2]!;
    if (inside(i0) || inside(i1) || inside(i2))
      local.push(i0, i1, i2);
  }
  const cards: Uint32Array = listCards();

  clear(positions, rest);
  for (const pose of POSES) {
    const blend: IAutoMovieMeshMorphTarget[] = targets.filter(
      ({ name }: IAutoMovieMeshMorphTarget): boolean =>
        pose.includes(name.replace(/(Left|Right)$/u, "")),
    );
    if (blend.length === 0) continue;
    const skin: Float64Array = Float64Array.from(positions);
    for (const target of blend) {
      const tPos: ArrayLike<number> = target.positions;
      const tIdx: ArrayLike<number> | null | undefined = target.indices;
      if (tIdx === null || tIdx === undefined) {
        for (let i: number = 0; i < tPos.length; ++i)
          skin[i]! += tPos[i]!;
      } else {
        for (let row: number = 0; row < tIdx.length; ++row) {
          const dst: number = 3 * tIdx[row]!;
          const src: number = 3 * row;
          skin[dst]! += tPos[src]!;
          skin[dst + 1]! += tPos[src + 1]!;
          skin[dst + 2]! += tPos[src + 2]!;
        }
      }
    }
    clear(skin, place(skin));
  }
  for (let i: number = 0; i < lift.length; ++i)
    if (lift[i]! > 0.001)
      throw new Error("The skin under a brow curves too sharply for its cards.");
  return lift;

  function clear(skin: ArrayLike<number>, strips: ArrayLike<number>): void {
    const surface: Float64Array = new Float64Array(9);
    const card: Float64Array = new Float64Array(9);
    const localTris: number = local.length / 3;
    const boxes: Float64Array = new Float64Array(5 * localTris);
    for (let i: number = 0, at: number = 0; i < local.length; i += 3, at += 5) {
      read(skin, local, i, surface);
      boxes[at] = Math.min(surface[1]!, surface[4]!, surface[7]!);
      boxes[at + 1] = Math.max(surface[1]!, surface[4]!, surface[7]!);
      boxes[at + 2] = Math.min(surface[2]!, surface[5]!, surface[8]!);
      boxes[at + 3] = Math.max(surface[2]!, surface[5]!, surface[8]!);
      boxes[at + 4] = Math.max(surface[0]!, surface[3]!, surface[6]!);
    }
    for (let j: number = 0; j < cards.length; j += 3) {
      read(strips, cards, j, card);
      const y0: number = Math.min(card[1]!, card[4]!, card[7]!);
      const y1: number = Math.max(card[1]!, card[4]!, card[7]!);
      const z0: number = Math.min(card[2]!, card[5]!, card[8]!);
      const z1: number = Math.max(card[2]!, card[5]!, card[8]!);
      const back: number = Math.min(card[0]!, card[3]!, card[6]!);
      const c0: number = cards[j]!;
      const c1: number = cards[j + 1]!;
      const c2: number = cards[j + 2]!;
      for (let i: number = 0, at: number = 0; i < local.length; i += 3, at += 5) {
        if (
          y0 > boxes[at + 1]! || y1 < boxes[at]! || z0 > boxes[at + 3]! || z1 < boxes[at + 2]! ||
          boxes[at + 4]! + MARGIN <= back
        )
          continue;
        read(skin, local, i, surface);
        const shortfall: number = MARGIN - measureHumanBrowGap(surface, card);
        if (shortfall > lift[c0]!) lift[c0] = shortfall;
        if (shortfall > lift[c1]!) lift[c1] = shortfall;
        if (shortfall > lift[c2]!) lift[c2] = shortfall;
      }
    }
  }
}

/** Distance a card keeps from the skin, metres. */
const MARGIN: number = 0.00005;

/** Expressions of one check, each a sum of full body shapes. */
const POSES: readonly (readonly string[])[] = [
  ["browOuterUp", "browInnerUp"],
  ["browDown"],
  ["eyeBlink"],
  ["eyeSquint", "cheekSquint"],
  ["eyeWide", "browInnerUp", "browOuterUp"],
];

/** Both diagonals of every card. */
function listCards(): Uint32Array {
  const { layers, rows, columns }: typeof HUMAN_BROW_STRIP = HUMAN_BROW_STRIP;
  const faces: number[] = [];
  for (let layer: number = 0; layer < layers; ++layer)
    for (let row: number = 0; row < rows - 1; ++row)
      for (let column: number = 0; column < columns - 1; ++column) {
        const a: number = (layer * rows + row) * columns + column;
        const b: number = a + 1;
        const c: number = b + columns;
        const d: number = a + columns;
        faces.push(a, b, c, a, c, d, a, b, d, b, c, d);
      }
  return Uint32Array.from(faces);
}

/** Copy one triangle's corners. */
function read(
  points: ArrayLike<number>,
  faces: ArrayLike<number>,
  offset: number,
  out: Float64Array,
): void {
  const a: number = 3 * faces[offset]!;
  const b: number = 3 * faces[offset + 1]!;
  const c: number = 3 * faces[offset + 2]!;
  out[0] = points[a]!;
  out[1] = points[a + 1]!;
  out[2] = points[a + 2]!;
  out[3] = points[b]!;
  out[4] = points[b + 1]!;
  out[5] = points[b + 2]!;
  out[6] = points[c]!;
  out[7] = points[c + 1]!;
  out[8] = points[c + 2]!;
}
