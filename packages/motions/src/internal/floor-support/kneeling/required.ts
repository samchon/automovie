import {
  prepareHumanRangeLimit,
} from "../../../compose/internal/prepareHumanRangeLimit";

/*
 * A range-table limit the kneel needs, signed degrees; throws when the table
 * has none.
 */
export function required(
  bone: Parameters<typeof prepareHumanRangeLimit>[0],
  motion: Parameters<ReturnType<typeof prepareHumanRangeLimit>>[0],
): number {
  const end: number | null = prepareHumanRangeLimit(bone)(motion);
  if (end === null) throw new Error(`${bone} has no ${motion} limit`);
  return end;
}
