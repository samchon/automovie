import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGap } from "./ILoftGap";
import type { ILoftGapSkin } from "./ILoftGapSkin";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";
import { slopeLoftReading } from "./slopeLoftReading";

const ZERO_GAP: ILoftGap = Object.freeze({ filled: 0, behind: 0 });

/**
 * Measure how far the gaps between a skin and the ones before it are filled at a point.
 *
 * Surfaces that face each other keep the gap between them as far as a ball of `LOFT_ROOM`
 * cells of the finest part rolls into it, whatever the radius of their join is. The cells
 * would break the narrower end of a gap or a wall off in steps, whose sides lie turned over.
 *
 * Every pair is read by its own two skins. So a gap stays filled up to a third skin that
 * ends it, whose slope would hide that the other two face each other.
 */
export function measureLoftGap(
  before: readonly ILoftGapSkin[], beside: ILoftGapSkin,
  /** Let the skin that another part takes over run out. */
  passing: boolean = true,
  /** Distance to the nearest of all these skins. */
  nearest: number = before.reduce((least, { reading: { distance } }) => Math.min(least, distance), beside.reading.distance),
  /** Optional local cell-size ceiling for the enclosing blend operation. */
  detail?: number,
): ILoftGap {
  let filled: number = 0;
  let behind: number = 0;
  const { reading: next, cell: finest } = beside;
  for (let i: number = 0; i < before.length; ++i) {
    const skin: ILoftGapSkin = before[i]!;
    const one: ILoftComposition.IReading = skin.reading;
    const cell: number = resolveLoftBlendDetail(detail, Math.min(finest, skin.cell));
    // Behind a ball the distances to both skins add up to less than its width.
    if (one.distance + next.distance >= 2 * LOFT_ROOM * cell) continue;
    skin.slope ??= slopeLoftReading(one);
    beside.slope ??= slopeLoftReading(next);
    const [ax, ay, az] = skin.slope;
    const [bx, by, bz] = beside.slope;
    const cosine: number = Math.max(-1, ax * bx + ay * by + az * bz);
    if (cosine >= 0) continue;
    // A ball that touches both skins has its middle at the radius from either. Behind it the gap is filled up to the ball.
    // It shrinks to nothing where the skins stand at a right angle, so a wide edge stays sharp.
    const ball: number = cosine * cosine * LOFT_ROOM * cell;
    const low: number = Math.min(one.distance, next.distance);
    const f: number = low - ball;
    const g: number = Math.max(one.distance, next.distance) - ball;
    if (f >= cosine * g || g >= cosine * f) continue;
    const both: number = passing ? one.hold * next.hold : 1;
    // The law of cosines, with the sum squared so that no rounding takes it below zero.
    const across: number = (f + g) * (f + g) - 2 * (1 + cosine) * f * g;
    const depth: number = both *
      Math.min(ball, f + Math.sqrt(across / (1 - cosine * cosine)));
    // A third skin that stands nearer has filled a part of it already.
    const own: number = depth - (low - nearest);
    if (own <= filled) continue;
    filled = own;
    behind = both * own / depth * (g - cosine * f) / ((f + g) * (1 - cosine));
  }
  return filled === 0 ? ZERO_GAP : { filled, behind };
}
