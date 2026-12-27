import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massOver } from "./massOver";
import { prepareMassReaders } from "./prepareMassReaders";

/**
 * List the bodies that a group takes up or lets go where one phase follows another.
 *
 * Each comes or goes with the motion that it has there.
 */
export function joinsBetween(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  before: IMassGroup.IPhase,
  after: IMassGroup.IPhase,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IJoin[]> {
  const { start } = after.interval;
  const joins: AutoMovieKinematicsMassMovement.IJoin[] = [];
  const add = (
    body: number,
    sign: 1 | -1,
  ): IAutoMovieStagingResult<null> => {
    const state: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, [body], massOf)(
      start,
      "left",
    );
    if (!state.success) return state;
    const { mass, centre, velocity } = state.value;
    if (mass > 0) joins.push({ mass: sign * mass, centre, velocity });
    return { success: true, value: null };
  };
  for (const body of after.bodies)
    if (!before.bodies.includes(body)) {
      const one: IAutoMovieStagingResult<null> = add(body, 1);
      if (!one.success) return one;
    }
  for (const body of before.bodies)
    if (!after.bodies.includes(body)) {
      const one: IAutoMovieStagingResult<null> = add(body, -1);
      if (!one.success) return one;
    }
  return { success: true, value: joins };
}
