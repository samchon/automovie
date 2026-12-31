import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * How far each side of the auricle has gone over into the skin of the head, from
 * none to one. In front the side that looks at the head goes under that skin
 * first, so no gap stays open behind the edge.
 *
 * @param rooted How far the edge grows out of the head at the turn.
 * @returns The weights for the visible and buried parts of the same section.
 */
export function rootHumanEar(
  turn: number,
  rooted: number,
): { readonly seen: number; readonly head: number } {
  const shared = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, rooted);
  const front = AutoMovieGeometryUnitStepOperations.smoothstepBetween(FRONT + EASE, FRONT - EASE, turn);
  if (front === 0) return { seen: shared, head: shared };
  const split = (part: number): number =>
    shared + front * (AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, part) - shared);
  return { seen: split(2 * rooted - 1), head: split(2 * rooted) };
}

/** The front of the helix lies before this turn, and the lobule behind it. */
const FRONT: number = 0.75;
/** Turn span over which the front split ramp eases into the shared lobule ramp. */
const EASE: number = 0.08;
