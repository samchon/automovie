import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsHolderReading,
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsStretchOrder,
} from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayedWay } from "./IPlayedWay";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { boundKeys } from "./boundKeys";
import { boundWays } from "./boundWays";
import { locateStatement } from "./locateStatement";
import { playWay } from "./playWay";

/**
 * Give every moment its second, and every way its time.
 *
 * It is asked again when a round has found that some movement needs longer. The declared
 * durations stand first in the list, so their numbers are the same in every round.
 *
 * A stated speed at the end of a way gives way before a stated second does. Only a way whose
 * latest end contradicts the rest loses it, and every other one keeps its speed.
 *
 * @param props.state What earlier rounds have found.
 */
export function setTimes(props: {
  readonly passes: IPasses;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly ways: readonly IWay[];
  readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
}): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, reads, ways, state } = props;
  const keyed: IAutoMovieStagingResult<readonly IAskedDuration[]> = boundKeys(passes, staging);
  if (!keyed.success) return keyed;
  // The bounds that no author wrote. Their order is the same whether the speeds count or not.
  const asked = (keeps: (way: IWay) => boolean): readonly IAskedDuration[] => [
    ...boundWays(staging, ways, keeps),
    ...keyed.value,
    ...state.durations,
    ...[...state.limits.values()].flat(),
  ];
  const solve = (keeps: (way: IWay) => boolean): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> =>
    passes.solveTimes(staging.staging.id, {
      moments: staging.moments,
      durations: [...staging.durations, ...asked(keeps).map(({ bound }): IAutoMovieResolvedDuration => bound)],
      tolerance: staging.staging.tolerance.time,
      events: [],
      wanted: state.wanted,
      cuts: [],
    });
  const askers: readonly number[] = asked(() => true).map(({ statement }) => statement);
  let times: IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> = solve(() => true);
  const bounded: readonly IWay[] = ways.filter((way) => (way.shortest?.most ?? null) !== null);
  if (!times.success && bounded.length > 0) {
    const without: IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> = solve(() => false);
    if (without.success) {
      times = without;
      const kept: Set<IWay> = new Set();
      // Alone, the only way has just been refused.
      for (const way of bounded.length === 1 ? [] : bounded) {
        const one: IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> = solve(
          (other) => other === way || kept.has(other),
        );
        if (!one.success) continue;
        times = one;
        kept.add(way);
      }
    }
  }
  if (!times.success) return times;

  const schedule: IAutoMovieStagingResult<IAutoMovieResolvedSchedule> = passes.cutPhases({
    staging,
    seconds: times.value.seconds,
    missed: times.value.missed,
  });
  if (!schedule.success) return schedule;

  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const played: IPlayedWay[] = [];
  for (const way of ways) {
    const one: IAutoMovieStagingResult<IPlayedWay> = playWay({ passes, staging, way, seconds: schedule.value.seconds });
    if (one.success) played.push(one.value);
    else {
      const here: readonly (string | number)[] = locateStatement(
        staging.staging.statements,
        staging.statements[way.statement]!.address,
      );
      errors.push(...one.errors.map((error) => ({ ...error, segments: [...here, ...error.segments] })));
    }
  }
  if (errors.length > 0) return { success: false, value: null, errors };

  const holders: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]> = passes.readHolders({
    staging,
    schedule: schedule.value,
  });
  if (!holders.success) return holders;
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging,
    schedule: schedule.value,
    reads,
    open: [],
  });
  if (!steps.success) return steps;
  return {
    success: true,
    value: {
      passes,
      staging,
      reads,
      schedule: schedule.value,
      ways: played,
      holders: holders.value,
      steps: steps.value,
      hurried: Array.from(
        new Set(
          Array.from(times.value.hurried, (duration) => askers[duration - staging.durations.length] ?? -1).filter(
            (statement) => statement !== -1,
          ),
        ),
      ),
    },
  };
}
