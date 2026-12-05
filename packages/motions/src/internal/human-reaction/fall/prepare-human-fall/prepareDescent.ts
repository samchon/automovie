import { AutoMovieEngineVector3, AutoMovieEngineMath, AutoMovieEngineFilmTolerance } from "@automovie/engine";

import type { IState as IPrepareHumanFallState } from "./IState";
import type { IDescent as IPrepareHumanFallDescent } from "./IDescent";
import { prepareVertical } from "./prepareVertical";
import { crossingLimit as prepareHumanFallCrossingLimit } from "./crossingLimit";
import { prepareDragInterval } from "./prepareDragInterval";
import { GRAVITY as PREPARE_HUMAN_FALL_GRAVITY } from "./GRAVITY";

/** A constant drag leg to a plane the given drop below its origin. */
export function prepareDescent(launch: IPrepareHumanFallState, k: number, drop: number): IPrepareHumanFallDescent {
  if (launch.velocity.x === 0 && launch.velocity.z === 0)
    return prepareVertical(launch, k, drop);
  const upper: number = prepareHumanFallCrossingLimit(launch, k, k, drop);
  const at: IPrepareHumanFallDescent["at"] = prepareDragInterval(
    launch,
    upper,
    (): number => k,
  );
  // The flight can have an apex, but starts above this plane and crosses it
  // only once. Budget the crossing as distance divided by a speed bound.
  const fastest: number = Math.max(
    AutoMovieEngineVector3.length(launch.velocity),
    Math.sqrt(PREPARE_HUMAN_FALL_GRAVITY / k),
  );
  const end: number = AutoMovieEngineMath.bracketedRoot(
    (t: number): number => (at(t).position.y - launch.position.y) + drop,
    0,
    upper,
    AutoMovieEngineFilmTolerance.REFINEMENT / (10 * fastest),
  );
  return { end, at };
}
