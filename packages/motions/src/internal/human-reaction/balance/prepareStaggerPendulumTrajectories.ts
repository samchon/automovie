import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { projectStaggerVectorToFloor } from "./stagger-pendulum/projectStaggerVectorToFloor";
import type { IStaggerRecoveryPhase } from "./stagger-recover/IStaggerRecoveryPhase";
import type { IStaggerRecoveryPhaseState } from "./stagger-recover/IStaggerRecoveryPhaseState";
import type {
  IStaggerRecoveryTrajectories,
} from "./stagger-recover/IStaggerRecoveryTrajectories";

/**
 * Prepare the pendulum's travel, pressure and extrapolation readers.
 *
 * The readers take action-local seconds.
 *
 * @param phases The pendulum's held-pressure spans, in the order it
 *   integrated them, their starts nondecreasing.
 * @param w The pendulum frequency, radians per second.
 * @param centre The entry centre, world metres.
 * @returns Readers of travel, pressure and extrapolation.
 */
export function prepareStaggerPendulumTrajectories(
  phases: readonly IStaggerRecoveryPhase[],
  w: number,
  centre: IAutoMovieVector3,
): IStaggerRecoveryTrajectories {
  const inverseFrequency: number = 1 / w;
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      phases.length,
      (index: number): number => phases[index]!.start,
    );

  // The last span whose start is at or before the second: the spans' starts
  // never decrease, as the pendulum appends each at its own clock.
  function stateAt(t: number): IStaggerRecoveryPhaseState {
    const found: IStaggerRecoveryPhase = phases[Math.max(
      0,
      firstAfter(t) - 1,
    )]!;
    return found.read(Math.max(0, t - found.start));
  }
  return {
    trajectory: (t: number): IAutoMovieVector3 => stateAt(t).s,
    pressure: (t: number): IAutoMovieVector3 =>
      projectStaggerVectorToFloor(
        AutoMovieEngineVector3.add(centre, stateAt(t).p),
      ),
    extrapolated: (t: number): IAutoMovieVector3 => {
      const { s, v }: ReturnType<typeof stateAt> = stateAt(t);
      return projectStaggerVectorToFloor(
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
