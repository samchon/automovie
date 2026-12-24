import { asinBinary64 } from "../binary64/binary64Operations";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";

/**
 * Most degrees from one straight edge to the next.
 *
 * @reference dox/user_guides/mesh/mesh.md of Open CASCADE Technology names 12 to 20
 *   degrees as the angular deflection that suits any model, since an angle takes
 *   no part in its size.
 */
const ROUND_TURN: number = 20;

/**
 * The fewest equal straight edges that replace an arc: their middles lie within
 * the film's position refinement of it, and none turns more than twenty degrees
 * from the last. A whole turn takes a multiple of four, which keeps its width and
 * depth.
 *
 * The middle of a chord over the angle `a` lies `2 r sin²(a / 4)` within the arc.
 * An edge that touches the arc instead has its corners `r (sec(a / 2) - 1)`
 * outside, which is the first formula for a radius one refinement larger.
 */
export function roundSegments(radius: number, degrees: number, { touch, within = FILM_REFINEMENT, turn = ROUND_TURN }: {
  /** Whether corners or edges lie on the arc. */
  readonly touch?: "vertex" | "face";
  /** Metres an edge may lie off the arc. */
  readonly within?: number;
  /** Most degrees between two edges. */
  readonly turn?: number;
} = {}): number {
  const base: number = touch === "face" ? radius + within : radius;
  const chord: number = base > within ? 4 * asinBinary64(Math.sqrt(within / (2 * base))) * (180 / Math.PI) : 180;
  const multiple: number = degrees === 360 ? 4 : 1;
  // An angle that the step divides must not gain an edge by rounding.
  return multiple * Math.max(1, Math.ceil(degrees / (multiple * Math.min(chord, turn)) * (1 - 1e-12)));
}
