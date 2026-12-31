import type { IMovement } from "../leg-solving/IMovement";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";

/**
 * Can the last correction supply the guide for this refinement?
 *
 * The correction owner supplies a prior attempt only for the same span,
 * input movement and clock in this preparation. Its entire knot sequence
 * must recur, including both rates at each seam. Once a split has lowered
 * the peak, a later refinement must also start from that improvement.
 * The new interior poses and the join that includes them are always solved.
 */
export function canKeepJoin(
  work: ISpanWork,
  knots: readonly ISolvedKnot[],
  prior?: ISpanWork,
  known?: ReadonlyMap<number, ISolvedKnot>,
  below?: IMovement,
): boolean {
  if (prior !== undefined && prior.span === work.span &&
    prior.knots === work.knots && prior.corrections === work.corrections &&
    prior.under === work.under && !prior.copied && prior.findings.length === 0 &&
    prior.between.length === 0 && knots.length >= 2 && knots.length === prior.knots.length &&
    knots.every((knot, i) => knot === prior.knots[i]) &&
    // A carried root can depend on a newly placed joint of its bearer.
    // A free root on the unchanged movement has only the two knot sides.
    work.span.unknowns.every(({ root, body }) => !root ||
      (below !== undefined &&
        !below.masses.some((mass) => mass.bodies.includes(body)) &&
        !below.pieces.some((piece) => piece.body === body && piece.holder !== -1)))) return true;

  // With equal end rates u, the triangular velocity above u needs
  // 4 |d - uh| / h², strictly below the single cubic's 6 |d - uh| / h².
  // Check the solved profile itself, not just the presence of a midpoint.
  const { acceleration: pair, span, corrections } = work;
  const axis = span.unknowns[0];
  if (!pair || !axis || axis.root || span.unknowns.length !== 1 || axis.coordinates.length !== 1 ||
    work.copied || !corrections.length || work.findings.length || work.unreachable?.length ||
    !known || knots.length !== 2 || work.knots.length < 3 ||
    knots[0] !== work.knots[0] || knots[1] !== work.knots.at(-1) ||
    knots[0]!.second !== pair.start || knots[1]!.second !== pair.end) return false;
  const coordinate = axis.coordinates[0]!;
  const at = (knot: ISolvedKnot) => knot.pose.bodies.find(({ body }) => body === axis.body);
  const first = at(knots[0]!);
  const last = at(knots[1]!);
  const u = first?.rates?.[coordinate];
  if (!first || !last || u === undefined || u !== last.rates?.[coordinate]) return false;
  const from = first.values[coordinate]!;
  const to = last.values[coordinate]!;
  const h = pair.end - pair.start;
  const middle = pair.start + h / 2;
  const a = 4 * (to - from - u * h) / (h * h);
  // Over a very short time the acceleration can pass the range of a number.
  if (h <= 0 || a === 0 || Math.abs(a) === Infinity ||
      middle <= pair.start || middle >= pair.end || !known.has(middle)) return false;
  return work.knots.every((knot) => {
    if (known.get(knot.second) !== knot || knot.yields !== undefined || knot.before !== undefined) return false;
    const pose = at(knot);
    const dt = Math.min(knot.second - pair.start, pair.end - knot.second);
    const offset = u * dt + 0.5 * a * dt * dt;
    return pose?.rates?.[coordinate] === u + a * dt &&
      pose.values[coordinate] === (knot.second <= middle ? from + offset : to - offset);
  });
}
