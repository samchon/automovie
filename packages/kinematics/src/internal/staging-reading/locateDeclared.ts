import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

/**
 * Find the place in the declared text that a place in the read one has. An entry of a list
 * counts those before it that were left out.
 *
 * @param leftOut Places of the declared text that the read one does not have.
 */
export function locateDeclared(
  leftOut: readonly Reading.ReadingPath[],
  segments: Reading.ReadingPath,
): Reading.ReadingPath {
  const found: (string | number)[] = [];
  for (const segment of segments) {
    let place: string | number = segment;
    if (typeof place === "number")
      for (const gap of gapsIn(leftOut, found))
      if (
      gap <=
      place
    )
      ++place;
    found.push(place);
  }
  return found;
}

/** The numbers of the entries that a list lost, from the first one on. */
function gapsIn(
  leftOut: readonly Reading.ReadingPath[],
  list: Reading.ReadingPath,
): readonly number[] {
  return leftOut.flatMap((one: Reading.ReadingPath): readonly number[] => {
    const last: string | number | undefined = one[list.length];
    return typeof last === "number" && one.length === list.length + 1 && list.every((
      step,
      index: number,
    ): boolean => step === one[index]) ? [last] : [];
  }).sort((a: number, b: number): number => a - b);
}
