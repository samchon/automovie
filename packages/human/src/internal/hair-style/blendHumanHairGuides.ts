import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_HAIR_WAYS as WAYS } from "./HUMAN_HAIR_WAYS";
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
 * @returns The lead there, a row itself where a row is nearest.
 */
export function blendHumanHairGuides(
  guides: readonly IHumanHairGuide[],
  at: Float64Array,
  sides: readonly number[],
  chance: number,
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
  const used: typeof same = same.slice(0, 3);
  const weights: number[] = used.map(({ distance }): number => {
    const d: number = Math.max(1e-3, distance);
    const weight: number = Math.max(1e-9, (Math.max(reach, 1.001 * d) - d) / d);
    return weight * weight;
  });
  if (
    first.tie === -1 &&
    used.some(({ guide }): boolean => opposeHumanHairWays(guide, first))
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
      if (opposeHumanHairWays(guide, used[led]!.guide)) weights[i] = 0;
    });
  }
  const total: number = weights.reduce(
    (sum: number, weight: number): number => sum + weight,
    0,
  );
  const mix = (read: (guide: IHumanHairGuide) => number): number =>
    used.reduce(
      (sum: number, { guide }, i: number): number => sum + weights[i]! / total * read(guide),
      0,
    );

  const offset: number[] = [0, 1, 2].map((axis: number): number =>
    at[axis]! - mix((guide: IHumanHairGuide): number => guide.root[axis]!));
  const ways: Float64Array = new Float64Array(4 * WAYS);
  for (let k: number = 0; k < WAYS; ++k) {
    // Beside the locks all the way, and at the tie with them.
    const share: number = k / (WAYS - 1);
    const apart: number = first.tie === -1 ? 1 : 1 - share * share;
    for (let axis: number = 0; axis < 4; ++axis)
      ways[4 * k +
        axis] = mix((guide: IHumanHairGuide): number => guide.ways[4 * k + axis]!) +
        (axis === 3 ? 0 : apart * offset[axis]!);
    const size: number = AutoMovieGeometryMath.hypot(ways[4 * k]!, ways[4 * k + 1]!, ways[4 * k + 2]!) ||
      1;
    for (let axis: number = 0; axis < 3; ++axis) ways[4 * k + axis]! /= size;
  }
  return {
    root: at.slice(),
    ways,
    length: mix(({ length }): number => length),
    rise: mix(({ rise }): number => rise),
    hold: mix(({ hold }): number => hold),
    turn: mix(({ turn }): number => turn),
    width: mix(({ width }): number => width),
    gather: mix(({ gather }): number => gather),
    stagger: mix(({ stagger }): number => stagger),
    weight: mix(({ weight }): number => weight),
    tie: first.tie,
    rope: first.rope,
    row: false,
  };
}
