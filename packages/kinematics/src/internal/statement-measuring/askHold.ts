import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { AskedDirection } from "./AskedDirection";
import { askRange } from "./askRange";
import { tellMeasured } from "./tellMeasured";

const NOTHING: AskedDirection = {
  type: "range",
  least: 0,
  most: 0,
  leastRate: 0,
  mostRate: 0,
};

/**
 * What the six directions between two frames ask at one second.
 *
 * An absent direction is held at 0. A direction that is kept from this very second has the
 * value that the pose gives it, so it asks for nothing. Neither does one that rests at a value
 * which nobody has chosen.
 */
export function askHold(
  resolved: IAutoMovieResolvedStatement,
  statement: number,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
  findings: StagedFinding[],
  plans?: askHold.Plans,
): readonly AskedDirection[] {
  let plan = plans?.get(statement);
  if (!plan) {
    plan = prepare(resolved, statement, hold, seconds);
    plans?.set(statement, plan);
  }
  if (plan.warnings.length) findings.push(...plan.warnings);
  return plan.directions.map((read) => read(second, side));
}

export declare namespace askHold {
  /** Per statement in one timed staging. The active side is chosen at each read. */
  export type Plans = Map<number, ReturnType<typeof prepare>>;
}

function prepare(
  resolved: IAutoMovieResolvedStatement,
  statement: number,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  seconds: Float64Array,
) {
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const warnings: StagedFinding[] = [];
  const directions: ((second: number, side: AutoMovieCompilerSide) => AskedDirection)[] = [];
  for (const name of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES) {
    const direction = hold[name];
    if (direction === undefined) directions.push(() => NOTHING);
    else if (direction.type === "open") directions.push(() => null);
    else if (direction.type === "kept") {
      const moment: number = walk.moment();
      directions.push((second) => seconds[moment] === second ? null : { type: "kept", moment });
    } else if (direction.type === "held") {
      const { least } = walkBounds(walk, seconds, { least: direction.value });
      directions.push((second, side) => ({
        type: "range",
        ...askRange({ least, most: least }, second, side),
      }));
    } else if (direction.type === "bounded") {
      const bounds = walkBounds(walk, seconds, direction);
      directions.push((second, side) => ({ type: "range", ...askRange(bounds, second, side) }));
    } else {
      directions.push(() => null);
      warnings.push({
        ...tellMeasured(
          statement, "missing", `The value at which ${name} stays`,
          `${name} rests at one value that is chosen for the whole time, and that value is not given. Each pose leaves it where it costs least.`,
          "Choose the place of the contact first, and state its value as held.",
        ),
        severity: "warning",
      });
    }
  }
  return { directions, warnings };
}
