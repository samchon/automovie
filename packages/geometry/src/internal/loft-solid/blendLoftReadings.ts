import type { ILoftComposition } from "./ILoftComposition";

/**
 * Join two solids at a point, within a radius of equal distance.
 *
 * The angle between the two surfaces shapes the seam, as in the gradient-based
 * blend of Gourmel and others (ACM TOG 32(2), 2013). Surfaces that cross round
 * into each other by a compact cubic smooth minimum. A surface that runs on in
 * the other passes over into it by their mean, which cannot swell. Surfaces that
 * face each other across a gap stay apart.
 *
 * Where both trace one skin, the share of each runs out towards the place at which
 * it leaves that skin, and the other takes over, as in the partition of unity of
 * Ohtake and others (ACM TOG 22(3), 2003). The rim of a part then leaves no edge.
 */
export function blendLoftReadings(
  a: ILoftComposition.IReading, b: ILoftComposition.IReading, radius: number,
  /** Let the skin that another part takes over run out. */
  passing: boolean = true,
): ILoftComposition.IReading {
  const [low, high] = a.distance <= b.distance ? [a, b] : [b, a];
  const apart: number = high.distance - low.distance;
  if (apart >= radius) return low;
  const [ax, ay, az]: [number, number, number] = slope(low);
  const [bx, by, bz]: [number, number, number] = slope(high);
  const cosine: number = (ax * bx +
    ay * by +
    az * bz) /
    (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) ||
    1);
  const crossing: number = Math.max(0, 1 - cosine * cosine);
  const running: number = cosine > 0 ? 1 - crossing : 0;
  const h: number = 1 - apart / radius;
  const share: number = h * h / 2;
  // Shares of both skins. Where the lower one runs out, the higher one remains.
  const own: number = passing ? low.hold : 1;
  const other: number = passing ? high.hold : 1;
  const both: number = own * other;
  const over: number = other * (1 - own) * h * h * (3 - 2 * h);
  const weight: number = both * (crossing * share +
    running * h * (1.5 * h -
    1)) +
    over;
  return {
    distance: low.distance + both * (running * share * apart - crossing * h * share * radius / 3) + over * apart,
    hold: own + h * (1 - own) * other,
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
