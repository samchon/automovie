import { TREE_MAX_BRANCHES } from "./TREE_MAX_BRANCHES";

/**
 * The admitted branch count.
 *
 * @param value The count asked for.
 * @returns It, or 0 when absent.
 * @throws {RangeError} For a count that is not a whole number from 0 to
 *   `TREE_MAX_BRANCHES`.
 */
export function branchCountTreeArchetype(value: number | undefined): number {
  const count: number = value ?? 0;
  if (!Number.isInteger(count) || count < 0 || count > TREE_MAX_BRANCHES)
    throw new RangeError(
      `tree branches must be a whole number from 0 to ${TREE_MAX_BRANCHES}, but was ${value}`,
    );
  return count;
}
