import type { IStatedCount } from "../IStatedCount";

/** The spokes of a wheel as they were stated, of which a rim needs three. */
export function spokeCount(count: number): IStatedCount {
  return { count, least: 3, reason: "Three spokes hold a rim round its hub." };
}
