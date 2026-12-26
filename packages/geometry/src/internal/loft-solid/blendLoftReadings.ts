import type { ILoftComposition } from "./ILoftComposition";

/** Skins that face each other round over this many cells of the finest part, since a narrower round breaks into teeth. */
const CELLS: number = 4;

/**
 * Join two solids at a point, within a radius of equal distance.
 *
 * The angle between the two surfaces shapes the seam, as in the gradient-based
 * blend of Gourmel and others (ACM TOG 32(2), 2013). Surfaces that cross round
 * into each other by a compact cubic smooth minimum. A surface that runs on in
 * the other passes over into it by their mean, which cannot swell. Surfaces that
 * face each other join over a few cells alone, so a wider gap between them stays.
 *
 * Where both trace one skin, the share of each runs out towards the place at which
 * it leaves that skin, and the other takes over, as in the partition of unity of
 * Ohtake and others (ACM TOG 22(3), 2003). The rim of a part then leaves no edge.
 *
 * Beside a fold of either skin the round is as narrow as the fold asks for, so a
 * wide join does not fill it. The wall that a cut has laid bare has no round at all:
 * what is joined after the cut covers its hollow and leaves both as they are.
 */
export function blendLoftReadings(
  a: ILoftComposition.IReading, b: ILoftComposition.IReading, widest: number,
  /** Let the skin that another part takes over run out. */
  passing: boolean = true,
): ILoftComposition.IReading {
  const [low, high] = a.distance <= b.distance ? [a, b] : [b, a];
  const apart: number = high.distance - low.distance;
  const wide: number = passing ? widest * (1 - Math.max(low.bare, high.bare)) : widest;
  if (apart >= wide) return low;
  const radius: number = passing ? Math.min(wide, 1 / Math.max(low.fold, high.fold)) : wide;
  const [ax, ay, az]: [number, number, number] = slope(low);
  const [bx, by, bz]: [number, number, number] = slope(high);
  // Where two skins have levelled each other out, as between two fingers, the slope is short and turns
  // about at once. Read with its length, its angle to a third skin has no step there.
  const cosine: number = ax * bx + ay * by + az * bz;
  const crossing: number = Math.max(0, 1 - cosine * cosine);
  const running: number = cosine > 0 ? 1 - crossing : 0;
  const near: number = cosine < 0 ? Math.min(wide, CELLS * Math.min(...[...low.parts, ...high.parts].map(({ part }) => part.solid.detail))) : 0;
  if (apart >= Math.max(radius, near)) return low;
  const facing: number = near > 0 ? (1 - crossing) * Math.max(0, 1 - apart / near) : 0;
  const h: number = Math.max(0, 1 - apart / radius);
  const share: number = h * h / 2;
  // Shares of both skins. Where the lower one runs out, the higher one remains.
  const own: number = passing ? low.hold : 1;
  const other: number = passing ? high.hold : 1;
  const both: number = own * other;
  const over: number = other * (1 - own) * h * h * (3 - 2 * h);
  const weight: number = both * (crossing * share + running * h * (1.5 * h - 1) + facing / 2) + over;
  return {
    distance: low.distance + both * (running * share * apart - crossing * h * share * radius / 3 - facing * (near - apart) / 4) + over * apart,
    hold: own + h * (1 - own) * other,
    fold: low.fold + weight * (high.fold - low.fold),
    bare: low.bare + weight * (high.bare - low.bare),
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
