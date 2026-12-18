import type {
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
} from "@automovie/interface";

import { bakeHumanSimulationWindow } from "../../simulation-playback/bakeHumanSimulationWindow";
import type { IMotionFilm } from "./IMotionFilm";
import { createMotionPlayback } from "./createMotionPlayback";

/**
 * Lay one physically solved window over a film, once the solver completed it.
 *
 * The copy shares the placed film and differs only in its windows: the
 * immutable model and the data of each window stay apart, as MuJoCo shares one
 * `mjModel` between the `mjData` states that step it (`mujoco/mjmodel.h`,
 * `mujoco/mjdata.h`).
 *
 * @param film The prepared film.
 * @param playback Its playback, whose displayed bodies the solver starts from.
 * @param window The window.
 * @param mode The physical policy of the window's bodies.
 * @returns The film with the window, or the same playback and what was refused.
 */
export async function simulateMotionFilm(
  film: IMotionFilm,
  playback: IAutoMovieMotionHumanPlayback,
  window: IAutoMovieMotionHumanSimulationWindow,
  mode: IAutoMoviePerformanceMode,
): Promise<Awaited<ReturnType<IAutoMovieMotionHumanPlayback["simulate"]>>> {
  const baked: Awaited<ReturnType<typeof bakeHumanSimulationWindow>> =
    await bakeHumanSimulationWindow(playback, film.state, window, mode);
  return {
    ...baked,
    value:
      baked.value === null
        ? playback
        : createMotionPlayback({
            ...film,
            windows: [...film.windows, baked.value],
          }),
  };
}
