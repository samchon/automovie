import type { IAutoMovieResolvedCoordinate } from "@automovie/interface";

/**
 * The numbers of the coordinates of a rig by the joint or channel that they belong to, in order.
 *
 * Whoever reads names in a rig makes it once with the rig and hands it on.
 */
export function groupRigNumbers(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
): ReadonlyMap<string, readonly number[]> {
  const numbers: Map<string, number[]> = new Map();
  coordinates.forEach(({ of }, number): void => {
    const own: number[] | undefined = numbers.get(of);
    if (own) own.push(number);
    else numbers.set(of, [number]);
  });
  return numbers;
}
