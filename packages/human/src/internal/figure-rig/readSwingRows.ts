import type { IAutoMovieRigCouplingSwing } from "@automovie/interface";

/** The value that a coordinate takes along with a ball that has swung by an angle, degrees. */
export function readSwingRows(
  rows: readonly IAutoMovieRigCouplingSwing.IRow[],
  angle: number,
): number {
  const next: number = rows.findIndex((row) => row.angle > angle);
  if (next === 0) return rows[0]!.follower;
  if (next < 0) return rows[rows.length - 1]!.follower;
  const [low, high] = [rows[next - 1]!, rows[next]!];
  const share: number = (angle - low.angle) / (high.angle - low.angle);
  return low.follower + share * (high.follower - low.follower);
}
