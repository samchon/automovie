import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseState } from "./IPoseState";
import { limitKey } from "./limitKey";

/**
 * List the limits that hold a finished pose back, each once.
 *
 * At rest these are the bounds that carry a load. With a wish that is missed the loads have no
 * size, so the limits are those that stand against the wishes.
 */
export function listLimits(
  { box }: Pick<IPoseState, "box">,
  { rows, pressed }: Pick<IPoseHold, "rows" | "pressed">,
  answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[],
): readonly IAutoMovieStagingOpponentLimit[] {
  const found: Map<string, IAutoMovieStagingOpponentLimit> = new Map();
  const add = (limit: IAutoMovieStagingOpponentLimit | null): void => {
    if (limit !== null)
      found.set(limitKey(limit), limit);
  };
  pressed.forEach((side: number, unknown: number): void => {
    if (side !== 0)
      add(box.limits[side > 0 ? pressed.length + unknown : unknown]!);
  });
  // An equation says how coordinates belong together and is no limit.
  for (const { presses, side, load, limit } of rows)
    if (
    presses &&
    side !== 0 &&
    load !== 0
  )
    add(limit);
  for (const { outcome } of answers)
    if (outcome.type === "impossible" || outcome.type === "nearest")
      for (const one of outcome.against) if (one.type === "limit") add(one);
  return [...found.values()];
}
