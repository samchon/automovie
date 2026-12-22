import type { IAutoMovieLoftContract } from "@automovie/interface";

/**
 * Admit a layer ring that encloses area in XZ, or throw naming the producer.
 */
export function ring(
  producer: string,
  layer: number,
  points: readonly (readonly [number, number, number])[],
): IAutoMovieLoftContract.IRing {
  let area: number = 0;
  for (let i: number = 0; i < points.length; i++) {
    const [x, , z]: readonly [number, number, number] = points[i]!;
    const q: readonly [number, number, number] =
      points[(i + 1) % points.length]!;
    area += x * q[2] - q[0] * z;
  }
  if (Math.abs(area) <= 0)
    throw new Error(
      `${producer}: layer ${layer}'s ring of ${points.length} points encloses no area`,
    );
  return points as IAutoMovieLoftContract.IRing;
}
