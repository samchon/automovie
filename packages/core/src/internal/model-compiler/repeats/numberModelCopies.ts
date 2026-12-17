import type { IAutoMovieModelRepeat } from "@automovie/interface";

/**
 * The number of every copy in its names.
 *
 * @throws {Error} If both or wrong numbers are stated, or not one for each copy.
 */
export function numberModelCopies(
  { first, numbers }: Pick<IAutoMovieModelRepeat, "first" | "numbers">,
  count: number,
): readonly number[] {
  if (first !== undefined && numbers !== undefined)
    throw new Error("its copies take either a first number or all of them");
  const result: readonly number[] =
    numbers ??
    Array.from({ length: count }, (_: unknown, i: number) => (first ?? 0) + i);
  if (result.length !== count)
    throw new Error(`it numbers ${result.length} copies but makes ${count}`);
  for (const number of result)
    if (!(Number.isSafeInteger(number) && number >= 0))
      throw new Error(`a copy cannot be number ${number}`);
  if (new Set(result).size !== count)
    throw new Error("two of its copies have one number");
  return result;
}
