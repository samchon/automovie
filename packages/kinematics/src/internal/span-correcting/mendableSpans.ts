import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { isUnborne } from "./isUnborne";

/**
 * Leave out what no solve of a pose would mend, and the spans of which nothing is left.
 *
 * A pose through which the movement was led has already answered a statement when its search came to
 * rest, or a proof stood against it, with everything open that the span opens. Where the movement
 * misses no more than the poses on both sides of a second do, the same question would get the same
 * answer. Without a movement of its mass no pose brings a body back over what bears it. Where the mass
 * leads the root, each pose stands under it already, and what its movement asks for beyond the contacts
 * goes to the next laying of the mass. Another key there would only bend the movement more.
 *
 * What is left out stays among the misses of the check, so it is told, and what tips over is still
 * asked for its mass.
 *
 * @param targets The poses through which the movement was led, rising.
 */
export function mendableSpans(
  spans: readonly IAutoMovieResolvedSpan[],
  violations: readonly IViolation[],
  { masses }: Pick<IMovement, "masses">,
  targets: readonly Pick<IPosedTarget, "second" | "knot">[],
  tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">,
): readonly IAutoMovieResolvedSpan[] {
  const isLost = (miss: IViolation, unknowns: IAutoMovieResolvedSpan["unknowns"]): boolean => {
    if (isUnborne(miss))
      return !masses.some(
        ({ bodies, interval: { start, end }, leads }) =>
          leads === false && start <= miss.worst && miss.worst <= end && bodies.some((body) => miss.bodies.includes(body)),
      );
    if (miss.statement < 0) return false;
    const asked: readonly Pick<IPosedTarget, "second" | "knot">[] = targets.filter(({ knot }) =>
      knot.asked.some(({ statements }) => statements.includes(miss.statement)));
    const after: number = asked.findIndex(({ second }) => second >= miss.worst);
    if (after < 0) return false;
    const sides: readonly Pick<IPosedTarget, "second" | "knot">[] = asked[after]!.second === miss.worst
      ? [asked[after]!]
      : asked.slice(Math.max(0, after - 1), after + 1);
    if (sides.length === 1 && sides[0]!.second !== miss.worst) return false;
    const { value, unit } = miss.remains;
    const spare: number = unit === "m" ? tolerance.distance : unit === "deg" ? tolerance.angle : 0;
    const left: readonly (number | null)[] = sides.map(({ knot }) => leftAtRest(knot, miss.statement, unit, unknowns));
    return left.every((one) => one !== null) && Math.abs(value) <= Math.max(...left as readonly number[]) + spare;
  };

  return spans.flatMap((span): readonly IAutoMovieResolvedSpan[] => {
    const kept: Int32Array = span.violations.filter((index) => !isLost(violations[index]!, span.unknowns));
    if (kept.length === span.violations.length) return [span];
    if (kept.length === 0) return [];
    // A lone second is that of the greatest miss, which may just have been left out.
    const isStated: boolean = span.seconds.length > 1 || span.seconds[0] !== span.worst ||
      Array.from(kept).some((index) => violations[index]!.worst === span.worst);
    if (isStated) return [{ ...span, violations: kept }];
    const { worst } = violations[kept[0]!]!;
    return [{ ...span, violations: kept, worst, seconds: Float64Array.of(worst) }];
  });
}

type IViolation = AutoMovieKinematicsBaseChecking.IViolation;

/**
 * What a pose lacks of a statement in one unit, or `null` when the statement is met there or another
 * solve could still find more.
 */
function leftAtRest(
  { asked, parts }: IPosedTarget["knot"],
  statement: number,
  unit: string,
  unknowns: IAutoMovieResolvedSpan["unknowns"],
): number | null {
  let left: number | null = null;
  for (const [index, part] of asked.entries()) {
    if (!part.statements.includes(statement)) continue;
    const solved: AutoMovieKinematicsPoseSolve.ISolved | undefined = parts[index];
    if (solved === undefined || !unknowns.every((one) => opens(part, one))) return null;
    let squared: number = 0;
    for (const { statement: of, outcome } of solved.answers) {
      if (of !== statement || outcome.type === "met") continue;
      if (outcome.type !== "nearest" && outcome.type !== "impossible") return null;
      // The directions of one place or turn are missed together, as the check counts them.
      if (outcome.remains.unit === unit) squared += outcome.remains.value * outcome.remains.value;
    }
    if (squared > 0) left = Math.max(left ?? 0, Math.sqrt(squared));
  }
  return left;
}

/** Whether a part lets everything move that a span opens at one body. */
function opens(
  { unknowns }: Pick<IAutoMovieResolvedPart, "unknowns">,
  { body, root, coordinates }: IAutoMovieResolvedPart.IUnknown,
): boolean {
  const own: IAutoMovieResolvedPart.IUnknown | undefined = unknowns.find((one) => one.body === body);
  return own !== undefined && (own.root || !root) && coordinates.every((one) => own.coordinates.includes(one));
}
