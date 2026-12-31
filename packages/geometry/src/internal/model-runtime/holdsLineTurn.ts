import { TURN_LIMIT } from "./TURN_LIMIT";

/**
 * Tell whether the turn that a table gives between two of its rows is close enough to the one
 * that keeps the length of a line.
 *
 * The lever is how fast the length of the line changes with the turn. It is known at the rows
 * and cannot fall by more than the points between them move, so the missed length divided by
 * the least lever bounds the missed turn. The turn may miss {@link TURN_LIMIT}.
 *
 * Near a dead centre the lever may vanish. Bound the angle from the cosine law there,
 * including a possible reversal between two equal end angles.
 */
export function holdsLineTurn(span: ILineTurnSpan): boolean {
  const { reach, sweep, travel, kept, miss } = span;
  const swung: number = reach * (sweep + TURN_LIMIT);
  const shortest: number = span.shortest - reach * TURN_LIMIT;
  if (shortest > 0) {
    const lever: number = span.lever - swung - (reach * (travel + swung)) / shortest;
    if (lever > 0 && miss <= lever * TURN_LIMIT) return true;
  }

  // Project both ends about the hinge. Their lengths have product Q. The anchor travels
  // straight, so its radius is at most the greater endpoint radius, at most reach + kept.
  // The arm moves by at most reach * sweep along the interpolated motion.
  const pull: number = reach + kept;
  const least: number = span.extent - reach * (travel + pull * sweep);
  if (least <= 0) return false;

  // A length miss changes Q cos(angle) by at most half the change in squared length.
  // On one branch, two angles differing by d differ in cosine by at least 2 (d / pi)^2.
  const residual: number = miss * (kept + miss / 2);
  const angle: number = Math.PI * Math.sqrt((residual / least) / 2);
  // Q sin(angle) has the chosen sign at both ends. Its second derivative in unit
  // interval time bounds any excursion to the other side by the chord error below.
  // Reflecting back to the chosen side costs 2 asin(|sin(angle)|) <= pi |sin(angle)|.
  const bow: number = reach * sweep * (pull * sweep + 2 * travel) / 8;
  return angle + Math.PI * (bow / least) <= TURN_LIMIT;
}

/** What is known of a line between two rows of its table. */
interface ILineTurnSpan {
  /** Lower bound on the product of the projected radii at the first row, square metres. */
  readonly extent: number;

  /** Length conserved by the hinge, metres. */
  readonly kept: number;

  /** Sum of all turns between the rows that move the end of the line, radians. */
  readonly sweep: number;

  /** How far the other end of the line slides between the rows, metres. */
  readonly travel: number;

  /** Greatest distance of the turned end from its axis, metres. */
  readonly reach: number;

  /** The greater lever of the two rows, metres. */
  readonly lever: number;

  /** Least length of the line between the rows, metres. */
  readonly shortest: number;

  /** Greatest difference between the length at the turn of the table and the kept length, metres. */
  readonly miss: number;
}
