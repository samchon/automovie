import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";
import { DIRECTION_NAMES } from "../staging-reading/DIRECTION_NAMES";
import type { AskedDirection } from "./AskedDirection";
import { askRange } from "./askRange";
import { refuseMeasured } from "./refuseMeasured";

const NOTHING: AskedDirection = { type: "range", least: 0, most: 0, leastRate: 0, mostRate: 0 };

/**
 * What the six directions between two frames ask at one second.
 *
 * An absent direction is held at 0. A direction that is kept from this very second has the
 * value that the pose gives it, so it asks for nothing.
 */
export function askHold(
  resolved: IAutoMovieResolvedStatement,
  statement: number,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<readonly AskedDirection[]> {
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const asked: AskedDirection[] = [];
  for (const name of DIRECTION_NAMES) {
    const direction = hold[name];
    if (direction === undefined) asked.push(NOTHING);
    else if (direction.type === "open") asked.push(null);
    else if (direction.type === "kept") {
      const moment: number = walk.moment();
      asked.push(seconds[moment] === second ? null : { type: "kept", moment });
    } else if (direction.type === "held") {
      const { least } = walkBounds(walk, seconds, { least: direction.value });
      asked.push({ type: "range", ...askRange({ least, most: least }, second, side) });
    } else if (direction.type === "bounded") asked.push({ type: "range", ...askRange(walkBounds(walk, seconds, direction), second, side) });
    else
      return refuseMeasured(
        statement, "missing", `The value at which ${name} stays`,
        `${name} rests at one value that is chosen for the whole time, and that value is not given.`,
        "Choose the place of the contact first, and state its value as held.",
      );
  }
  return { success: true, value: asked };
}
