import type { IGearTie } from "./IGearTie";

/**
 * List some coordinates with all those that share their loads through couplings.
 *
 * @param bears Whether something holds a coordinate that is no strength of its own. A load ends there.
 */
export function reachTied(
  ties: readonly Pick<IGearTie, "coordinates">[],
  from: readonly number[],
  bears: (coordinate: number) => boolean,
): readonly number[] {
  const reached: Set<number> = new Set(from);
  // A set goes on to what is added while it is read.
  for (const coordinate of reached)
    for (const { coordinates } of ties)
      if (coordinates.includes(coordinate))
        for (const other of coordinates)
        if (
        !bears(other)
      )
        reached.add(other);
  return [...reached];
}
