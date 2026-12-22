import type { ILoftComposition } from "./ILoftComposition";

/**
 * Join two solids at a point, within a radius of equal distance.
 *
 * The angle between the two surfaces shapes the seam, as in the gradient-based
 * blend of Gourmel and others (ACM TOG 32(2), 2013). Surfaces that cross round
 * into each other by a compact cubic smooth minimum. A surface that runs on in
 * the other passes over into it by their mean, which cannot swell. Surfaces that
 * face each other across a gap stay apart.
 */
export function blendLoftReadings(
  a: ILoftComposition.IReading, b: ILoftComposition.IReading, radius: number,
): ILoftComposition.IReading {
  const [low, high] = a.distance <= b.distance ? [a, b] : [b, a];
  const apart: number = high.distance - low.distance;
  if (apart >= radius) return low;
  const [ax, ay, az]: [number, number, number] = slope(low);
  const [bx, by, bz]: [number, number, number] = slope(high);
  const cosine: number = (ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1);
  const crossing: number = Math.max(0, 1 - cosine * cosine);
  const running: number = cosine > 0 ? 1 - crossing : 0;
  const h: number = 1 - apart / radius;
  const share: number = h * h / 2;
  const weight: number = crossing * share + running * h * (1.5 * h - 1);
  return {
    distance: low.distance - crossing * h * share * radius / 3 + running * share * apart,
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
