import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

/**
 * How far one side of the auricle has gone over into the skin of the head, from
 * none to one. In front the side that looks at the head goes under that skin
 * first, so no gap stays open behind the edge.
 *
 * @param rooted How far the edge grows out of the head at the turn.
 * @param side The side that is seen, or the one that looks at the head.
 */
export function rootHumanEar(
  turn: number,
  rooted: number,
  side: "seen" | "head",
): number {
  if (turn > FRONT) return U.smoothstepBetween(0, 1, rooted);
  return U.smoothstepBetween(0, 1, side === "seen" ? 2 * rooted - 1 : 2 * rooted);
}

/** The front of the helix lies before this turn, and the lobule behind it. */
const FRONT: number = 0.75;
