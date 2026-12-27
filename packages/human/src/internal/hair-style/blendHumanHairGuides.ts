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
  const reachable: readonly IHumanHairGuide[] = guides.some(beside)
    ? guides.filter(beside)
    : guides;
  const near: { readonly guide: IHumanHairGuide; readonly distance: number }[] = reachable
    .map((guide: IHumanHairGuide) => ({ guide, distance: measureHumanHairWay(guide, at).distance }))
    .sort((a, b): number => a.distance - b.distance);
  const first: IHumanHairGuide = near[0]!.guide;
  if (first.row) return first;
  const same: typeof near = near.filter(({ guide }): boolean =>
    guide.tie === first.tie && guide.rope === first.rope && !guide.row);
  const reach: number = same.length > 3
    ? same[3]!.distance
    : 1.5 * same[same.length - 1]!.distance;
  const used: typeof near = same.slice(0, 3);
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

  const ways: Float64Array = new Float64Array(4 * WAYS);
  for (let k: number = 0; k < WAYS; ++k) {
    // Beside the locks all the way, and at the tie with them.
    const share: number = k / (WAYS - 1);
    const apart: number = first.tie === -1 ? 1 : 1 - share * share;
    for (let axis: number = 0; axis < 4; ++axis)
      ways[4 * k +
        axis] = mix((guide: IHumanHairGuide): number => guide.ways[4 * k + axis]!) +
        (axis === 3 ? 0 : apart * (at[axis]! - mix((
          guide: IHumanHairGuide,
        ): number => guide.root[axis]!)));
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
