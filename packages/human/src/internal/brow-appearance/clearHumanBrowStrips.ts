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
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < rest.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, rest[i]! - 0.015);
    high[i % 3] = Math.max(high[i % 3]!, rest[i]! + 0.015);
  }
  function inside(vertex: number): boolean {
    return [0, 1, 2].every((k: number): boolean =>
      positions[3 * vertex + k]! >= low[k]! && positions[3 * vertex + k]! <= high[k]!);
  }
  const local: number[] = [];
  for (let offset: number = 0; offset < indices.length; offset += 3)
    if (inside(indices[offset]!) || inside(indices[offset + 1]!) || inside(indices[offset + 2]!))
      local.push(indices[offset]!, indices[offset + 1]!, indices[offset + 2]!);
  const cards: Uint32Array = listCards();

  clear(positions, rest);
  for (const pose of POSES) {
    const blend: IAutoMovieMeshMorphTarget[] = targets.filter(
      ({ name }: IAutoMovieMeshMorphTarget): boolean =>
        pose.includes(name.replace(/(Left|Right)$/u, "")),
    );
    if (blend.length === 0) continue;
    const skin: Float64Array = Float64Array.from(positions);
    for (const target of blend)
      for (let i: number = 0; i < target.positions.length; ++i) {
        const row: number = Math.floor(i / 3);
        skin[3 * (target.indices?.[row] ?? row) + (i % 3)]! += target.positions[i]!;
      }
    clear(skin, place(skin));
  }
  for (const amount of lift)
    if (!(amount <= 0.001))
      throw new Error("The skin under a brow curves too sharply for its cards.");
  return lift;

  function clear(skin: ArrayLike<number>, strips: ArrayLike<number>): void {
    const surface: Float64Array = new Float64Array(9);
    const card: Float64Array = new Float64Array(9);
    const boxes: Float64Array = new Float64Array(5 * local.length / 3);
    for (let i: number = 0; i < local.length; i += 3) {
      read(skin, local, i, surface);
      boxes.set(bound(surface), 5 * i / 3);
    }
    for (let j: number = 0; j < cards.length; j += 3) {
      read(strips, cards, j, card);
      const [y0, y1, z0, z1]: number[] = bound(card);
      const back: number = Math.min(card[0]!, card[3]!, card[6]!);
      for (let i: number = 0; i < local.length; i += 3) {
        const at: number = 5 * i / 3;
        if (
          y0! > boxes[at + 1]! || y1! < boxes[at]! || z0! > boxes[at + 3]! || z1! < boxes[at + 2]! ||
          boxes[at + 4]! + MARGIN <= back
        )
          continue;
        read(skin, local, i, surface);
        const shortfall: number = MARGIN - measureHumanBrowGap(surface, card);
        for (let k: number = 0; k < 3; ++k)
          lift[cards[j + k]!] = Math.max(lift[cards[j + k]!]!, shortfall);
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
  for (let k: number = 0; k < 9; ++k)
    out[k] = points[3 * faces[offset + Math.floor(k / 3)]! + (k % 3)]!;
}

/** Height and sideways range of a triangle, and its foremost depth. */
function bound(t: Float64Array): number[] {
  return [
    Math.min(t[1]!, t[4]!, t[7]!), Math.max(t[1]!, t[4]!, t[7]!),
    Math.min(t[2]!, t[5]!, t[8]!), Math.max(t[2]!, t[5]!, t[8]!),
    Math.max(t[0]!, t[3]!, t[6]!),
  ];
}
