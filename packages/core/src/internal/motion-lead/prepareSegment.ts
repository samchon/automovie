import { prepareSegment as prepareKeyframeSegment } from "../keyframes/keyframeSearch/prepareSegment";

/**
 * The index of the knot interval holding a value of a non-decreasing table,
 * by bisection; the last interval for the table's end.
 */
export function prepareSegment(
  table: readonly number[],
): (
  value: number,
) => number {
  return prepareKeyframeSegment(
    table.length,
    (index: number): number => table[index]!,
    "next",
  );
}
