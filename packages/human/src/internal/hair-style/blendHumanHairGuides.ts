import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_HAIR_WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairGuide } from "./IHumanHairGuide";
import type { IHumanHairLead } from "./IHumanHairLead";
import { measureHumanHairWay } from "./measureHumanHairWay";
import { opposeHumanHairWays } from "./opposeHumanHairWays";

/**
 * Lead the hair at a place of the scalp by the authored locks around it.
 *
 * The three nearest locks on its side of every part are blended. Their weight
 * falls to zero at the distance of the fourth, so no seam appears where the
 * three change. Locks that are gathered or bound otherwise than the nearest one
 * take no part. A hair keeps its place beside its locks along the way and comes
 * to the tie with them.
 *
 * Locks that set off in opposite directions are not blended, because their mean
 * leads nowhere and would leave a bald line between them. Free hair there follows
 * one of them, by a chance that is the root of its weight, so the hair of both
 * sides crosses over a wide band as it does at a whorl. The weight itself falls so
 * fast that the hair would part along a line.
 *
 * @reference [GroomLab](https://github.com/thekesslereffect/groomlab): the weight `((R - d) /
 *   (R d)) ^ 2` and the reach at the next guide. The method alone is taken. Distances are
 *   angles round the head, not ways along the skin
 *
 * @param guides Authored locks.
 * @param at Unit direction of the place.
 * @param sides Its side of each part.
 * @param chance Which of opposed locks leads, zero to one.
 * @param blends Optional pairs of normalized weights and unit-length
 *   shares for an immutable design that will be drawn at several lengths.
 * @param start First of six available entries in that table.
 * @returns The lead there, a row itself where a row is nearest.
 */
export function blendHumanHairGuides(
  guides: readonly IHumanHairGuide[],
  at: Float64Array,
  sides: readonly number[],
  chance: number,
  blends?: Float64Array,
  start: number = 0,
): IHumanHairLead {
  const beside = (guide: IHumanHairGuide): boolean =>
    guide.sides.every(
      (side: number, i: number): boolean => side * sides[i]! >= 0,
    );
  const side: readonly IHumanHairGuide[] = guides.filter(beside);
  const reachable: readonly IHumanHairGuide[] = side.length > 0 ? side : guides;
  const distances: Float64Array = new Float64Array(reachable.length);
  let closest: number = 0;
  for (let i: number = 0; i < reachable.length; ++i) {
    distances[i] = measureHumanHairWay(reachable[i]!, at).distance;
    if (distances[i]! < distances[closest]!) closest = i;
  }
  const first: IHumanHairGuide = reachable[closest]!;
  if (first.row) return first;
  // Strict comparison leaves equally distant guides in their authored order.
  const same: { readonly guide: IHumanHairGuide; readonly distance: number }[] = [];
  for (let i: number = 0; i < reachable.length; ++i) {
    const guide: IHumanHairGuide = reachable[i]!;
    if (guide.tie !== first.tie || guide.rope !== first.rope || guide.row) continue;
    const distance: number = distances[i]!;
    let slot: number = same.length;
    while (slot > 0 && distance < same[slot - 1]!.distance) --slot;
    if (slot === 4) continue;
    same.splice(slot, 0, { guide, distance });
    if (same.length > 4) same.pop();
  }
  const reach: number = same.length > 3
    ? same[3]!.distance
    : 1.5 * same[same.length - 1]!.distance;
  if (same.length === 4) same.pop();
  const used: typeof same = same;
  const weights: number[] = used.map(({ distance }): number => {
    const d: number = Math.max(1e-3, distance);
    const weight: number = Math.max(1e-9, (Math.max(reach, 1.001 * d) - d) / d);
    return weight * weight;
  });
  if (
    first.tie === -1 &&
    used.some(({ guide }): boolean => guide !== first && opposeHumanHairWays(guide, first))
  ) {
    const chances: number[] = weights.map((weight: number): number =>
      Math.sqrt(weight),
    );
    let left: number = chance *
      chances.reduce((
      sum: number,
      share: number,
    ): number => sum + share, 0);
    let led: number = 0;
    while (led < used.length - 1 && left >= chances[led]!)
      left -= chances[led++]!;
    used.forEach(({ guide }, i: number): void => {
      if (i !== led && opposeHumanHairWays(guide, used[led]!.guide)) weights[i] = 0;
    });
  }
  const total: number = weights.reduce(
    (sum: number, weight: number): number => sum + weight,
    0,
  );
  for (let i: number = 0; i < used.length; ++i) weights[i]! /= total;
  if (blends !== undefined)
    for (let i: number = 0; i < used.length; ++i) {
      blends[start + 2 * i] = weights[i]!;
      blends[start + 2 * i + 1] = used[i]!.guide.length;
    }
  // Accumulate in increasing distance order. An opposed lock has zero
  // weight, so it supplies neither a path nor any of these attributes.
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let length: number = 0;
  let rise: number = 0;
  let hold: number = 0;
  let turn: number = 0;
  let width: number = 0;
  let gather: number = 0;
  let stagger: number = 0;
  let weight: number = 0;
  const ways: Float64Array = new Float64Array(4 * HUMAN_HAIR_WAYS);
  for (let i: number = 0; i < used.length; ++i) {
    const share: number = weights[i]!;
    if (share === 0) continue;
    const guide: IHumanHairGuide = used[i]!.guide;
    const root: Float64Array = guide.root;
    x += share * root[0]!;
    y += share * root[1]!;
    z += share * root[2]!;
    length += share * guide.length;
    rise += share * guide.rise;
    hold += share * guide.hold;
    turn += share * guide.turn;
    width += share * guide.width;
    gather += share * guide.gather;
    stagger += share * guide.stagger;
    weight += share * guide.weight;
    const path: Float64Array = guide.ways;
    for (let k: number = 0; k < ways.length; ++k)
      ways[k]! += share * path[k]!;
  }
  const offset: number[] = [at[0]! - x, at[1]! - y, at[2]! - z];
  for (let k: number = 0; k < HUMAN_HAIR_WAYS; ++k) {
    const share: number = k / (HUMAN_HAIR_WAYS - 1);
    const apart: number = first.tie === -1 ? 1 : 1 - share * share;
    for (let axis: number = 0; axis < 3; ++axis)
      ways[4 * k + axis]! += apart * offset[axis]!;
    const size: number = AutoMovieGeometryMath.hypot(ways[4 * k]!, ways[4 * k + 1]!, ways[4 * k + 2]!) ||
      1;
    for (let axis: number = 0; axis < 3; ++axis) ways[4 * k + axis]! /= size;
  }
  return {
    root: at.slice(),
    ways,
    length,
    rise,
    hold,
    turn,
    width,
    gather,
    stagger,
    weight,
    tie: first.tie,
    rope: first.rope,
    row: false,
  };
}
