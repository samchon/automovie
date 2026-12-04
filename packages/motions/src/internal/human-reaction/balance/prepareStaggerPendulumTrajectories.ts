import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { StaggerPendulum } from "../../../reaction/internal/StaggerPendulum";
import type { staggerRecover } from "../../../reaction/internal/staggerRecover";

/*
 * Prepare the readers of the pendulum's held-pressure spans at action-local
 * seconds.
 * Parameter phases: The pendulum's spans, in the order it integrated them, their
 * starts nondecreasing.
 * Parameter w: The pendulum frequency, radians per second.
 * Parameter centre: The entry centre, world metres.
 * Returns: Readers of travel, pressure and extrapolation.
 */
export function prepareStaggerPendulumTrajectories(
  phases: readonly staggerRecover.IPhase[],
  w: number,
  centre: IAutoMovieVector3,
): staggerRecover.ITrajectories {
  const inverseFrequency: number = 1 / w;
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      phases.length,
      (index: number): number => phases[index]!.start,
    );

  // The last span whose start is at or before the second: the spans' starts
  // never decrease, as the pendulum appends each at its own clock.
  function stateAt(t: number): staggerRecover.IPhaseState {
    const found: staggerRecover.IPhase = phases[Math.max(
      0,
      firstAfter(t) - 1,
    )]!;
    return found.read(Math.max(0, t - found.start));
  }
  return {
    trajectory: (t: number): IAutoMovieVector3 => stateAt(t).s,
    pressure: (t: number): IAutoMovieVector3 =>
      StaggerPendulum.flat(AutoMovieEngineVector3.add(centre, stateAt(t).p)),
    extrapolated: (t: number): IAutoMovieVector3 => {
      const { s, v }: ReturnType<typeof stateAt> = stateAt(t);
      return StaggerPendulum.flat(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.add(
            s,
            AutoMovieEngineVector3.scale(v, inverseFrequency),
          ),
        ),
      );
    },
  };
}
