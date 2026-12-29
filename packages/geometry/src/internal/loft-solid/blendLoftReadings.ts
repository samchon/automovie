import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGap } from "./ILoftGap";
import type { ILoftGapSkin } from "./ILoftGapSkin";
import { SAME_SKIN } from "./SAME_SKIN";
import { measureLoftGap } from "./measureLoftGap";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";
import { slopeLoftReading } from "./slopeLoftReading";

/**
 * Join two solids at a point, within a radius of equal distance.
 *
 * The angle between the two surfaces shapes the seam, as in the gradient-based
 * blend of Gourmel and others (ACM TOG 32(2), 2013). Surfaces that cross round
 * into each other by a compact cubic smooth minimum. A surface that runs on in
 * the other passes over into it by their mean, which cannot swell. That passage is as
 * wide as the turn between the two asks for, since a wider one lifts the lower surface
 * towards one that never meets it. Surfaces that face each other fill a gap that is too
 * narrow for the cells.
 *
 * Where both trace one skin, the share of each runs out towards the place at which
 * it leaves that skin, and the other takes over, as in the partition of unity of
 * Ohtake and others (ACM TOG 22(3), 2003). The rim of a part then leaves no edge.
 *
 * Beside a fold of either skin the round is as narrow as the fold asks for, so a
 * wide join does not fill it.
 */
export function blendLoftReadings(
  a: ILoftComposition.IReading, b: ILoftComposition.IReading, widest: number,
  /** Let the skin that another part takes over run out. */
  passing: boolean = true,
  /** Both readings, with what is known of them already. */
  one: ILoftGapSkin = prepareLoftGapSkin(a),
  another: ILoftGapSkin = prepareLoftGapSkin(b),
  /** Where one of the two is a join itself, the gaps between its own skins and the other solid. */
  gap?: ILoftGap,
  /** Optional local cell-size ceiling for the enclosing blend operation. */
  detail?: number,
): ILoftComposition.IReading {
  const effectiveGap: ILoftGap =
    gap ?? measureLoftGap([one], another, passing, undefined, detail);
  const [lower, higher] = a.distance <= b.distance ? [one, another] : [another, one];
  const [low, high] = [lower.reading, higher.reading];
  const apart: number = high.distance - low.distance;
  const radius: number = passing
    ? Math.min(widest, 1 / Math.max(low.fold, high.fold))
    : widest;
  if (apart >= radius && effectiveGap.filled === 0) return low;
  lower.slope ??= slopeLoftReading(low);
  higher.slope ??= slopeLoftReading(high);
  const [ax, ay, az] = lower.slope;
  const [bx, by, bz] = higher.slope;
  // Where two skins have levelled each other out, as between two fingers, the slope is short and turns
  // about at once. Read with its length, its angle to a third skin has no step there.
  const cosine: number = ax * bx + ay * by + az * bz;
  const crossing: number = Math.max(0, 1 - cosine * cosine);
  const running: number = cosine > 0 ? 1 - crossing : 0;
  const h: number = apart < radius ? 1 - apart / radius : 0;
  const share: number = h * h / 2;
  const cell: number = resolveLoftBlendDetail(detail, Math.min(one.cell, another.cell));
  // Skins that run level have one direction, so their mean needs no more room than the grid that carries it.
  const narrow: number = Math.min(
    radius,
    Math.max(radius * Math.sqrt(crossing), SAME_SKIN * cell),
  );
  const level: number = apart < narrow ? 1 - apart / narrow : 0;
  // Shares of both skins. Where the lower one runs out, the higher one remains.
  const own: number = passing ? low.hold : 1;
  const other: number = passing ? high.hold : 1;
  const both: number = own * other;
  const passage: number = h * h * (3 - 2 * h);
  const over: number = other * (1 - own) * passage;
  // Only the share held by both splits between a round and a mean by angle.
  // What neither holds always takes the mean. Otherwise swapping the nearer
  // skin at equal distance loses part of that share and changes the slope.
  const even: number = running * both + (1 - own) * (1 - other);
  const beside: number = both * crossing * share +
    even * level * (1.5 * level -
    1) +
    over;
  // Across a filled gap each skin takes over from the other one.
  const weight: number = beside + effectiveGap.behind * (1 - 2 * beside);
  return {
    distance: low.distance + even * level * level * apart / 2 - both * crossing * h * share * radius / 3 + over * apart - effectiveGap.filled,
    // Complementary shares cover one whole skin. Their overlap cannot cover it twice.
    hold: own + passage * Math.min(1 - own, other),
    fold: low.fold + weight * (high.fold - low.fold),
    parts: [
      ...low.parts.map((entry) => ({ ...entry, weight: entry.weight * (1 - weight) })),
      ...high.parts.map((entry) => ({ ...entry, weight: entry.weight * weight })),
    ],
  };
}
