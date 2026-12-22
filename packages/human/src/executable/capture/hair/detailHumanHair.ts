import * as THREE from "three";

import {
  orderHumanHairGuides,
  widenHumanHair,
} from "../../../internal/scalp-hair";

/**
 * Let one hair buffer draw a leading share of its cards, each wider.
 *
 * The index is rewritten once in the shuffled card order, so a share is a
 * prefix of it, and the width becomes a relative morph target, which every pass
 * of the renderer applies. The full share draws the same triangles as before.
 * Cards are cut out by a mask and write depth, so the order of their triangles
 * leaves the picture as it is.
 *
 * A row holds two corners, and a triangle joins two successive rows. Rows
 * without a joining triangle belong to different cards. A folded guide has no
 * card, so the guides cannot tell the cards apart.
 *
 * @param geometry Buffer built from the cut, its rows in card order.
 * @returns Index count after each card in the new order.
 */
export function detailHumanHair(geometry: THREE.BufferGeometry): Uint32Array {
  const index: THREE.BufferAttribute | null = geometry.index;
  if (index === null) throw new Error("Expected indexed hair.");
  const source: number[] = Array.from(index.array);
  const rows: number = geometry.getAttribute("position").count / 2;
  const joined: Uint8Array = new Uint8Array(rows);
  for (let i: number = 0; i < source.length; i += 3)
    joined[Math.floor(Math.max(source[i]!, source[i + 1]!, source[i + 2]!) / 2)] = 1;
  const owners: Uint32Array = new Uint32Array(rows);
  let cards: number = 0;
  for (let row: number = 0; row < rows; ++row)
    owners[row] = joined[row] === 1 ? cards - 1 : cards++;
  const triangles: number[][] = Array.from({ length: cards }, (): number[] => []);
  for (let i: number = 0; i < source.length; i += 3)
    triangles[owners[Math.floor(source[i]! / 2)]!]!.push(
      source[i]!, source[i + 1]!, source[i + 2]!,
    );
  const ends: Uint32Array = new Uint32Array(cards);
  let offset: number = 0;
  orderHumanHairGuides(cards).forEach((
    card: number,
    place: number,
  ): void => {
    for (const corner of triangles[card]!) index.array[offset++] = corner;
    ends[place] = offset;
  });
  index.needsUpdate = true;
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [new THREE.BufferAttribute(widenHumanHair({
    positions: Array.from(geometry.getAttribute("position").array),
    uvs: Array.from(geometry.getAttribute("uv").array),
    indices: source,
  }), 3)];
  return ends;
}
