import { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";

/** The admitted branch count. */
export function branchCountTreeArchetype(value: number | undefined): number {
  const count: number = value ?? 0;
  if (
    !Number.isInteger(count) ||
    count < 0 ||
    count > AutoMovieArchetypeTree.MAX_BRANCHES
  )
    throw new RangeError(
      `tree branches must be a whole number from 0 to ${AutoMovieArchetypeTree.MAX_BRANCHES}, but was ${value}`,
    );
  return count;
}
