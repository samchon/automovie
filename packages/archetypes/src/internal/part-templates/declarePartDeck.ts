import type { IAutoMoviePart } from "@automovie/interface";

/**
 * Construct an ordered readonly list of independent part declarations from a sequence of items.
 */
export function declarePartDeck<T>(
  items: readonly T[],
  build: (item: T, index: number) => IAutoMoviePart,
): readonly IAutoMoviePart[] {
  return items.map((item: T, index: number): IAutoMoviePart => build(item, index));
}
