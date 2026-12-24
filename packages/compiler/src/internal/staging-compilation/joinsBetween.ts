import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import type { ITimed } from "./ITimed";
import { massOver } from "./massOver";
import { simulatedIn } from "./simulatedIn";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * List the bodies that a group takes up or lets go where one phase follows another.
 *
 * Each comes or goes with the motion that it has there. What bears it on the other side of
 * that second tells how its weight passes over: something that rests brings its load along,
 * and something in flight brings none.
 */
export function joinsBetween(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  before: IMassGroup.IPhase,
  after: IMassGroup.IPhase,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IJoin[]> {
  const { staging, holders } = timed;
  const { start } = after.interval;
  const joins: AutoMovieKinematicsMassMovement.IJoin[] = [];
  const add = (
    body: number,
    sign: 1 | -1,
    phase: number,
  ): IAutoMovieStagingResult<null> => {
    const state: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, [body])(
      start,
      "left",
    );
    if (!state.success) return state;
    const { mass, centre, velocity, turning } = state.value;
    // What moves by itself follows its weight, whatever loose thing holds it.
    const isBorne: boolean = !simulatedIn(timed).some((one) => one.phase === phase && one.bodies.includes(body)) && holders.some(
      (held) => held.body === body && held.phase === phase && held.relations.length > 0,
    );
    if (mass > 0)
      joins.push({
        mass: sign * mass, centre, velocity, turning,
        acceleration: isBorne ? ZERO : staging.staging.gravity,
      });
    return { success: true, value: null };
  };
  for (const body of after.bodies)
    if (!before.bodies.includes(body)) {
      const one: IAutoMovieStagingResult<null> = add(body, 1, before.phase);
      if (!one.success) return one;
    }
  for (const body of before.bodies)
    if (!after.bodies.includes(body)) {
      const one: IAutoMovieStagingResult<null> = add(body, -1, after.phase);
      if (!one.success) return one;
    }
  return { success: true, value: joins };
}
