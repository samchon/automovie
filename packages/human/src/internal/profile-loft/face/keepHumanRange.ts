import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Keep the part of a range in which a condition has room, up to where it runs out.
 *
 * The limit found lies inside by the stated way, so the condition holds on it.
 *
 * @param room Room that the condition leaves, which crosses zero no more than once over the range.
 * @param exact Way along the range to which the limit is found.
 * @returns The kept range, or none where the condition holds nowhere on it.
 */
export function keepHumanRange(
  room: (part: number) => number,
  [least, most]: readonly [least: number, most: number],
  exact: number,
): readonly [least: number, most: number] | undefined {
  const [first, last]: [number, number] = [room(least), room(most)];
  if (first < 0 && last < 0) return undefined;
  if (first >= 0 && last >= 0) return [least, most];
  const limit: number = AutoMovieGeometryMath.bracketedRoot(
    (part) => part === least ? first : part === most ? last : room(part),
    least,
    most,
    exact,
  );
  return first >= 0
    ? [least, Math.max(least, limit - exact)]
    : [Math.min(most, limit + exact), most];
}
