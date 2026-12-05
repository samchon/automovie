import "../../../generation/AutoMovieHumanBodySurfacePhases";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

/**
 * Normals with every slit pinch on its faces' own normal. A pinch lies on
 * the parent and on both children, where the skin turns, so the parent's
 * surface normal it would otherwise take stood up to 37 degrees off its
 * faces on f1 and m2 (the crotch's front 22 to 23). Applied after the ring
 * blend only: a neighbour on the smooth parent averaged with a pinch's
 * crease normal stood 38 degrees off its own surface behind the crotch.
 */
export function humanBodySurfaceContactHeld(
  pinned: ReadonlySet<number>,
  faces: readonly number[],
  normals: number[],
): number[] {
  const out: number[] = [...normals];
  for (const v of pinned) {
    const l: number = Math.hypot(
      faces[3 * v]!,
      faces[3 * v + 1]!,
      faces[3 * v + 2]!,
    );
    if (l > 1e-12)
      for (let k: number = 0; k < 3; k++)
        out[3 * v + k] = faces[3 * v + k]! / l;
  }
  return out;
}
