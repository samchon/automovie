import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

export function boundMeshQueryPoint(
  node: Readonly<Pick<IAutoMovieSpatialQueryEntry, "low" | "high">>,
  point: readonly number[],
  cutoff: number = Infinity,
): number {
  const low: number[] = node.low;
  const high: number[] = node.high;
  const px: number = point[0]!;
  const x: number =
    px < low[0]! ? low[0]! - px : px > high[0]! ? px - high[0]! : 0;
  const xx: number = x * x;
  if (xx > cutoff) return xx;

  const py: number = point[1]!;
  const y: number =
    py < low[1]! ? low[1]! - py : py > high[1]! ? py - high[1]! : 0;
  const xy: number = xx + y * y;
  if (xy > cutoff) return xy;

  const pz: number = point[2]!;
  const z: number =
    pz < low[2]! ? low[2]! - pz : pz > high[2]! ? pz - high[2]! : 0;
  return xy + z * z;
}
