import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Way from the middle of an eyeball to where the skin behind a lid's margin meets it.
 *
 * On the eyeball that is straight in from the margin. A margin beyond the eyeball
 * sees it end on a circle, and the way goes to that circle's foremost side.
 *
 * @param from Back edge of the margin from the middle of the eyeball: left, up and forward.
 * @param radius Radius on which the back edges lie.
 */
export function faceHumanEyeball(
  from: AutoMovieVector3Tuple,
  radius: number,
): AutoMovieVector3Tuple {
  const own: AutoMovieVector3Tuple = V.unit(from) ?? AHEAD;
  // The radius and sight line meet at a right angle. The line from
  // the centre to the margin is the hypotenuse of that triangle.
  const cos: number = Math.min(1, radius / (V.norm(from) || radius));
  if (cos === 1) return own;
  const across: AutoMovieVector3Tuple | null = V.unit(
    V.sub(AHEAD, V.scale(own, V.dot(own, AHEAD))),
  );
  return across
    ? V.combine([
        [cos, own],
        [Math.sqrt((1 - cos) * (1 + cos)), across],
      ])
    : own;
}

const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
