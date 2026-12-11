import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { TREE_MAX_BRANCHES } from "./TREE_MAX_BRANCHES";

/**
 * The admitted branch count.
 *
 * @param value The count asked for.
 * @param errors Optional findings collected by the tree construction.
 * @returns It, or 0 when absent.
 * @throws {RangeError} For a count that is not a whole number from 0 to
 *   `TREE_MAX_BRANCHES`.
 */
export function branchCountTreeArchetype(
  value: number | undefined,
  errors?: IAutoMovieArchetypeError[],
): number {
  const count: number = value ?? 0;
  if (Number.isInteger(count) && count >= 0 && count <= TREE_MAX_BRANCHES)
    return count;
  const reason: string =
    `tree branches must be a whole number from 0 to ${TREE_MAX_BRANCHES}, but was ${value}`;
  if (errors === undefined) throw new RangeError(reason);
  errors.push(createArchetypeError({
    kind: "parameter",
    archetype: "tree",
    axis: "branches",
    value: count,
    feasible: { kind: "range", minimum: 0, maximum: TREE_MAX_BRANCHES, unit: "" },
    reason,
    fix: "choose a whole number of lower branches in the listed range",
  }));
  return 0;
}
