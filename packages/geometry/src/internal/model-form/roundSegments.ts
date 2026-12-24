import { asinBinary64 } from "../binary64/binary64Operations";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";

/**
 * The fewest equal straight edges that replace an arc: their middles lie within
 * the film's position refinement of it, and none turns more than twenty degrees
 * from the last. A whole turn takes a multiple of four, which keeps its width and
 * depth.
 *
 * With `from`, corners on the arc also stand at every quarter direction inside
 * it, where the arc has its greatest height or width, if at most twice the edges
 * do that. A half circle so takes an even count. An arc whose ends admit none
 * stays within the refinement of its height.
 *
 * The middle of a chord over the angle `a` lies `2 r sin²(a / 4)` within the arc.
 * An edge that touches the arc instead has its corners `r (sec(a / 2) - 1)`
 * outside, which is the first formula for a radius one refinement larger.
 */
export function roundSegments(radius: number, degrees: number, { from, touch, within = FILM_REFINEMENT, turn = ROUND_TURN }: {
  /** Least angle of the arc in degrees, counted from an axis of the round. */
  readonly from?: number;
  /** Whether corners or edges lie on the arc. */
  readonly touch?: "vertex" | "face";
  /** Metres an edge may lie off the arc. */
  readonly within?: number;
  /** Most degrees between two edges. */
  readonly turn?: number;
} = {}): number {
  const base: number = touch === "face" ? radius + within : radius;
  const chord: number = base > within
    ? 4 * asinBinary64(Math.sqrt(within / (2 * base))) * (180 / Math.PI)
    : 180;
  const multiple: number = degrees === 360 ? 4 : 1;
  // An angle that the step divides must not gain an edge by rounding.
  const fewest: number = multiple *
    Math.max(1, Math.ceil(degrees / (multiple * Math.min(chord, turn)) * (1 - 1e-12)));
  // An edge that touches the arc meets a quarter direction best with its middle.
  if (from === undefined || touch === "face") return fewest;
  const quarters: number[] = [];
  for (
    let at: number = (Math.floor(from / 90) +
    1) *
    90;
    at < from + degrees;
    at += 90
  )
    quarters.push((at - from) / degrees);
  for (let count: number = fewest; count <= 2 * fewest; count += multiple)
    if (
      quarters.every((share: number): boolean => Math.abs(share * count - Math.round(share * count)) <= SHARE)
    )
      return count;
  return fewest;
}

/**
 * Most degrees from one straight edge to the next.
 *
 * @reference dox/user_guides/mesh/mesh.md of Open CASCADE Technology names 12 to 20
 *   degrees as the angular deflection that suits any model, since an angle takes
 *   no part in its size.
 */
const ROUND_TURN: number = 20;

/** Part of one edge that the rounding of an arc's ends can move a corner. */
const SHARE: number = 1e-9;
