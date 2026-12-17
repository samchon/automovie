import * as THREE from "three";

import {
  orderHumanHairGuides,
  widenHumanHair,
  type IHumanScalpHair,
} from "../../../internal/scalp-hair";

/**
 * Let one hair buffer draw a leading share of its guides, each wider.
 *
 * The index is rewritten once in the shuffled guide order, so a share is a
 * prefix of it, and the width becomes a relative morph target, which every pass
 * of the renderer applies. The full share draws the same triangles as before.
 *
 * @param geometry Buffer built from the cut, in guide order.
 * @param hair Cut that emitted it.
 * @returns Index count after each guide in the new order.
 */
export function detailHumanHair(
  geometry: THREE.BufferGeometry,
  hair: IHumanScalpHair,
): Uint32Array {
  const index: THREE.BufferAttribute | null = geometry.index;
  if (index === null) throw new Error("Expected indexed hair.");
  const source: number[] = Array.from(index.array);
  const starts: Uint32Array | undefined = hair.strands?.starts;
  // A planar guide always takes the same share. A draped one takes a share of
  // its segments.
  const unit: number = starts === undefined
    ? source.length / hair.guides
    : source.length / (starts[hair.guides]! - hair.guides);
  function start(guide: number): number {
    return unit * (starts === undefined ? guide : starts[guide]! - guide);
  }
  const ends: Uint32Array = new Uint32Array(hair.guides);
  let offset: number = 0;
  orderHumanHairGuides(hair.guides).forEach((
    guide: number,
    place: number,
  ): void => {
    for (let i: number = start(guide); i < start(guide + 1); ++i)
      index.array[offset++] = source[i]!;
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
