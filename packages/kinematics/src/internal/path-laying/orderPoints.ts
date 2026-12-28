import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellWay } from "./tellWay";

/**
 * The points of a way in the order of their seconds, without those that have none of their own.
 *
 * A point before the begin is never passed, and neither is one whose moment never comes. Of two
 * points at one second the first in the text counts, because a frame is at one place at a time. The
 * second one contradicts it only where it asks for something else.
 *
 * @param seconds The second of each point after the begin.
 * @param repeats Whether a point asks for nothing beside what an earlier one states.
 * @param skipped How many points of the declared course lie before these.
 * @param findings Gets what was put into another order or left out.
 */
export function orderPoints(
  seconds: Float64Array,
  repeats: (point: number, earlier: number) => boolean,
  skipped: number,
  findings: StagedFinding[],
  begin: number = 0,
): readonly number[] {
  const order: number[] = [];
  const coming: number[] = [];
  seconds.forEach((second, point) => {
    if (second < Infinity) {
      coming.push(point);
      return;
    }
    findings.push(tellWay({
      kind: "missing", value: null, expected: "A moment that comes",
      reason: `Point ${skipped + point} lies at a moment that never comes, so the way leaves it out.`,
      fix: "Give the point a moment that happens, or leave it out.",
    }, ["course", "points", skipped + point]));
  });
  const late: number | undefined = coming.find(
    (point, index) => index > 0 && seconds[point]! < seconds[coming[index - 1]!]!,
  );
  if (late !== undefined)
    findings.push(tellWay({
      kind: "conflict", value: seconds[late]!, expected: "Points in the order of their moments",
      reason: `Point ${skipped + late} is passed at ${seconds[late]} s, before the one in front of it. The way passes all points in the order of their moments.`,
      fix: "Order the points by their moments.",
    }, ["course", "points", skipped + late], "warning"));
  for (
    const point of
    coming.sort((a, b) => seconds[a]! - seconds[b]! || a - b)
  ) {
    const second: number = seconds[point]!;
    const before: number | undefined = order.at(-1);
    if (second >= begin && (before === undefined || second > seconds[before]!)) {
      order.push(point);
      continue;
    }
    if (before !== undefined && repeats(point, before)) continue;
    findings.push(tellWay({
      kind: "conflict", value: second, expected: "A moment of its own behind the begin",
      reason: before === undefined ? `Point ${skipped + point} is passed ${begin - second} s before the way begins, so the way leaves it out.`
        : `Point ${skipped + point} is passed at ${second} s like point ${skipped + before}, and a frame is at one place at a time. The way leaves point ${skipped + point} out.`,
      fix: "Give the point a moment of its own on the way.",
    }, ["course", "points", skipped + point]));
  }
  return order;
}
