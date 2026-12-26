import type { ILoftComposition } from "./ILoftComposition";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { SAME_SKIN } from "./SAME_SKIN";

/**
 * Join two solids at a point, within a radius of equal distance.
 *
 * The angle between the two surfaces shapes the seam, as in the gradient-based
 * blend of Gourmel and others (ACM TOG 32(2), 2013). Surfaces that cross round
 * into each other by a compact cubic smooth minimum. A surface that runs on in
 * the other passes over into it by their mean, which cannot swell. That passage is as
 * wide as the turn between the two asks for, since a wider one lifts the lower surface
 * towards one that never meets it. Surfaces that
 * face each other keep the gap between them as far as a ball of `LOFT_ROOM` cells
 * of the finest part rolls into it, whatever the radius is. The cells would break the
 * narrower end of a gap or a wall off in steps, whose sides lie turned over.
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
): ILoftComposition.IReading {
  const [low, high] = a.distance <= b.distance ? [a, b] : [b, a];
  const apart: number = high.distance - low.distance;
  const radius: number = passing ? Math.min(widest, 1 / Math.max(low.fold, high.fold)) : widest;
  let cell: number = Infinity;
  for (const { part } of low.parts) cell = Math.min(cell, part.solid.detail);
  for (const { part } of high.parts) cell = Math.min(cell, part.solid.detail);
  if (apart >= Math.max(widest, 2 * LOFT_ROOM * cell)) return low;
  const [ax, ay, az]: [number, number, number] = slope(low);
  const [bx, by, bz]: [number, number, number] = slope(high);
  // Where two skins have levelled each other out, as between two fingers, the slope is short and turns
  // about at once. Read with its length, its angle to a third skin has no step there.
  const cosine: number = ax * bx + ay * by + az * bz;
  const crossing: number = Math.max(0, 1 - cosine * cosine);
  const running: number = cosine > 0 ? 1 - crossing : 0;
  // A ball that touches both skins has its middle at the radius from either. Behind it the gap is filled up to the ball.
  // It shrinks to nothing where the skins stand at a right angle, so a wide edge stays sharp.
  const ball: number = cosine < 0 ? cosine * cosine * LOFT_ROOM * cell : 0;
  const [f, g]: [number, number] = [low.distance - ball, high.distance - ball];
  const behind: number = cosine < 0 && f < cosine * g && g < cosine * f ? (g - cosine * f) / ((f + g) * (1 - cosine)) : 0;
  if (apart >= radius && behind === 0) return low;
  const filled: number = behind > 0
    ? Math.min(ball, low.distance - ball + Math.sqrt((f * f + g * g - 2 * cosine * f * g) / crossing))
    : 0;
  const h: number = apart < radius ? 1 - apart / radius : 0;
  const share: number = h * h / 2;
  // Skins that run level have one direction, so their mean needs no more room than the grid that carries it.
  const narrow: number = Math.min(radius, Math.max(radius * Math.sqrt(crossing), SAME_SKIN * cell));
  const level: number = apart < narrow ? 1 - apart / narrow : 0;
  // Shares of both skins. Where the lower one runs out, the higher one remains.
  const own: number = passing ? low.hold : 1;
  const other: number = passing ? high.hold : 1;
  const both: number = own * other;
  const over: number = other * (1 - own) * h * h * (3 - 2 * h);
  const weight: number = both * (crossing * share * (1 - 2 * behind) + running * level * (1.5 * level - 1) + behind) + over;
  return {
    distance: low.distance + both * (running * level * level * apart / 2 - crossing * h * share * radius / 3 - filled) + over * apart,
    hold: own + h * (1 - own) * other,
    fold: low.fold + weight * (high.fold - low.fold),
    parts: [
      ...low.parts.map((entry) => ({ ...entry, weight: entry.weight * (1 - weight) })),
      ...high.parts.map((entry) => ({ ...entry, weight: entry.weight * weight })),
    ],
  };
}

function slope(reading: ILoftComposition.IReading): [number, number, number] {
  const n: [number, number, number] = [0, 0, 0];
  for (const { weight, reading: { normal } } of reading.parts)
    for (let i = 0; i < 3; ++i) n[i]! += weight * normal[i]!;
  return n;
}
