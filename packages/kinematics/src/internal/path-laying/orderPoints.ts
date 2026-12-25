import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellWay } from "./tellWay";

/**
 * The points of a way in the order of their seconds, without those that have none of their own.
 *
 * A point before the begin is never passed, and of two points at one second the first in the text
 * counts, because a frame is at one place at a time.
 *
 * @param findings Gets what was put into another order or left out.
 */
export function orderPoints(
  seconds: Float64Array,
  findings: StagedFinding[],
): readonly number[] {
  const order: number[] = [];
  const all: readonly number[] = Array.from(seconds, (_, index) => index);
  const late: number = all.findIndex(
    (index) => index > 0 && seconds[index]! < seconds[index - 1]!,
  );
  if (late !== -1)
    findings.push(tellWay({
      kind: "conflict", value: seconds[late]!, expected: "Points in the order of their moments",
      reason: `Point ${late} is passed at ${seconds[late]} s, before the one in front of it. The way passes all points in the order of their moments.`,
      fix: "Order the points by their moments.",
    }, ["course", "points", late], "warning"));
  for (
    const point of
    [...all].sort((a, b) => seconds[a]! - seconds[b]! || a - b)
  ) {
    const second: number = seconds[point]!;
    const before: number | undefined = order.at(-1);
    if (second >= 0 && (before === undefined || second > seconds[before]!)) {
      order.push(point);
      continue;
    }
    findings.push(tellWay({
      kind: "conflict", value: second, expected: "A moment of its own behind the begin",
      reason: second < 0 ? `Point ${point} is passed ${-second} s before the way begins, so the way leaves it out.`
        : `Point ${point} is passed at ${second} s like point ${before}, and a frame is at one place at a time. The way leaves point ${point} out.`,
      fix: "Give the point a moment of its own on the way.",
    }, ["course", "points", point]));
  }
  return order;
}
