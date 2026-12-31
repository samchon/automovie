import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Way from the middle of an eyeball to where the skin behind a lid's margin meets it.
 *
 * On the eyeball that is straight in from the margin. A margin beyond the eyeball
 * sees it end on a circle, and the way goes to that circle's foremost side.
 *
 * @param from Back edge of the margin from the middle of the eyeball: left, up and forward.
 * @param radius Equatorial radius on which the back edges lie.
 * @param axial Scleral semi-axis along the gaze.
 * @param dome Depth of the corneal cap at the same transverse position.
 * @returns Unit direction in the frame where each semi-axis has length one.
 */
export function faceHumanEyeball(
  from: AutoMovieVector3Tuple,
  radius: number,
  axial: number = radius,
  dome: number = -Infinity,
): AutoMovieVector3Tuple {
  // Affine scaling preserves tangency. A point seated on the corneal
  // dome already touches the eye even when it stands above the sclera.
  const point: AutoMovieVector3Tuple = [
    from[0] / radius, from[1] / radius, from[2] / axial,
  ];
  const length: number = AutoMovieGeometrySolidVector.norm(point);
  if (length === 0) return AHEAD;
  const own: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(point, 1 / length);
  if (length <= 1 || from[2] <= dome) return own;
  // The radius and sight line meet at a right angle. The line from
  // the centre to the margin is the hypotenuse of that triangle.
  const cos: number = 1 / length;
  const across: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.sub(AHEAD, AutoMovieGeometrySolidVector.scale(own, AutoMovieGeometrySolidVector.dot(own, AHEAD))),
  );
  return across
    ? AutoMovieGeometrySolidVector.combine([
        [cos, own],
        [Math.sqrt((1 - cos) * (1 + cos)), across],
      ])
    : own;
}

const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
