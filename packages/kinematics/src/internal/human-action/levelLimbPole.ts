import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * The bend pole that brings the middle joint of a two-link limb as near a height
 * as the limb allows, on the outward side.
 *
 * With the ends fixed the middle joint runs on a circle about the line through
 * them. Its two highest-reaching directions there are the upward normal of the
 * line and the level one, so the height fixes the share of the first and the
 * outward side the sign of the second.
 */
export function levelLimbPole(
  root: Vector,
  tip: Vector,
  upper: number,
  lower: number,
  height: number,
  outward: Vector,
): Vector {
  const chord: Vector = V.subtract(tip, root);
  const length: number = V.length(chord);
  if (length <= 0) return V.addScaled(root, outward, upper);
  const axis: Vector = V.scale(chord, 1 / length);
  const along: number = Math.max(-upper, Math.min(upper, (length * length + upper * upper - lower * lower) / (2 * length)));
  const radius: number = Math.sqrt((upper - along) * (upper + along));
  const centre: Vector = V.addScaled(root, axis, along);
  const steep: number = Math.hypot(axis.x, axis.z);
  // On a vertical line the whole circle lies at one height.
  if (steep <= 0) return V.addScaled(centre, outward, upper);
  const rise: Vector = V.scale(V.addScaled(UP, axis, -axis.y), 1 / steep);
  const flat: Vector = V.cross(rise, axis);
  const climb: number = radius > 0 ? Math.max(-1, Math.min(1, (height - centre.y) / (radius * steep))) : 0;
  const across: number = Math.sqrt((1 - climb) * (1 + climb)) * (V.dot(flat, outward) < 0 ? -1 : 1);
  return V.addScaled(V.addScaled(centre, rise, climb * upper), flat, across * upper);
}
