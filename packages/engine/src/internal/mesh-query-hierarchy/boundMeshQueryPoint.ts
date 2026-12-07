import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

export function boundMeshQueryPoint(
  node: Readonly<Pick<IAutoMovieSpatialQueryEntry, "low" | "high">>,
  point: readonly number[],
  cutoff: number = Infinity,
): number {
  const low: number[] = node.low;
  const high: number[] = node.high;
  const x: number = Math.max(0, low[0]! - point[0]!, point[0]! - high[0]!);
  const xx: number = x * x;
  if (xx > cutoff) return xx;

  const y: number = Math.max(0, low[1]! - point[1]!, point[1]! - high[1]!);
  const xy: number = xx + y * y;
  if (xy > cutoff) return xy;

  const z: number = Math.max(0, low[2]! - point[2]!, point[2]! - high[2]!);
  return xy + z * z;
}
