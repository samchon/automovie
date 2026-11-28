import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

/*
 * Tag an authored coupling once. A tagged coupling passes through; an earlier
 * untagged one follows its one supplied member, which the coupling types keep
 * exclusive (`ratio` and `table` exclude each other).
 */
export function readAffordanceCoupling(
  input: IAutoMovieAffordanceCoupling.IInput,
): IAutoMovieAffordanceCoupling {
  if (input.type !== undefined) return input;
  return input.ratio !== undefined
    ? { ...input, type: "ratio", ratio: input.ratio }
    : { ...input, type: "table", table: input.table };
}
