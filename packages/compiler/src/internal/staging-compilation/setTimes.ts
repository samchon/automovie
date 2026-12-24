import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedReads,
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
import { cutSchedule } from "./cutSchedule";
import { placeFinding } from "./placeFinding";
import { playWay } from "./playWay";
import { settleMoments } from "./settleMoments";

/**
 * Give every moment its second, and every way its time.
 *
 * It is asked again when a round has found that some movement needs longer. The declared
 * durations stand first in the list, so their numbers are the same in every round.
 *
 * A stated speed at the end of a way gives way before a stated second does. Only a way whose
 * latest end contradicts the rest loses it, and every other one keeps its speed.
 *
 * No event and no choice is judged yet, so their moments never come. What waits for one does
 * not happen, and the answer holds the staging as it is played without it.
 *
 * @param props.keys Numbers of the rows of keys whose limits do not count.
 * @param props.state What earlier rounds have found.
 */
export function setTimes(props: {
  readonly passes: IPasses;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly ways: readonly IWay[];
  readonly keys?: ReadonlySet<number>;
  readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
}): IAutoMovieStagingResult<ITimed> {
  const { staging, ways, state } = props;
  const told: IPasses.IFinding[] = [];
  const passes: IPasses = { ...props.passes, tell: (finding) => told.push(finding) };
  const keyed: readonly IAskedDuration[] = boundKeys(passes, staging, props.keys ?? new Set());
  const events: readonly AutoMovieKinematicsMomentTimes.IEvent[] = [
    ...staging.statements.flatMap(({ statement, from }) => (statement.type === "instant" && statement.at?.type === "event" ? [from] : [])),
    ...staging.choices.map(({ moment }) => moment),
  ].map((moment) => ({ moment, second: null }));
  const cuts: readonly AutoMovieKinematicsMomentTimes.ICut[] = staging.statements.flatMap(({ cuts: moments, from, to }) =>
    from === -1 ? [] : Array.from(moments, (moment) => ({ moment, from, to })),
  );
  // The bounds that no author wrote. Their order is the same whether the speeds count or not.
  const asked = (keeps: (way: IWay) => boolean): readonly IAskedDuration[] => [
    ...boundWays(staging, ways, keeps),
    ...keyed,
    ...state.durations,
    ...[...state.limits.values()].flat(),
  ];
  const solve = (keeps: (way: IWay) => boolean): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> =>
    passes.solveTimes(staging.staging.id, {
      moments: staging.moments,
      durations: [...staging.durations, ...asked(keeps).map(({ bound }): IAutoMovieResolvedDuration => bound)],
      tolerance: staging.staging.tolerance.time,
      events,
      wanted: state.wanted,
      cuts,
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

  const cut: ReturnType<typeof cutSchedule> = cutSchedule(passes, settleMoments(staging, times.value.seconds), times.value);
  if (!cut.success) return cut;
  const { staging: settled, schedule } = cut.value;
  const isWhole: boolean = settled.statements.every(({ statement }, number) => statement === staging.statements[number]!.statement);
  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = isWhole
    ? { success: true, value: props.reads }
    : passes.findReads(`${staging.staging.id}/settled`, { staging: settled });
  if (!reads.success) return reads;

  const errors: IPasses.IFinding[] = [];
  const played: IPlayedWay[] = [];
  for (const way of ways) {
    if (settled.statements[way.statement]!.statement.type !== "path") continue;
    const one: IAutoMovieStagingResult<IPlayedWay> = playWay({
      passes: { ...passes, tell: (finding) => passes.tell(placeFinding(settled, way.statement, finding)) },
      staging: settled,
      way,
      seconds: schedule.seconds,
    });
    if (one.success) played.push(one.value);
    else errors.push(...one.errors.map((error) => placeFinding(settled, way.statement, error)));
  }
  if (errors.length > 0) return { success: false, value: null, errors };

  const holders: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]> = passes.readHolders({
    staging: settled,
    schedule,
  });
  if (!holders.success) return holders;
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging: settled,
    schedule,
    reads: reads.value,
    open: [],
  });
  if (!steps.success) return steps;
  return {
    success: true,
    value: {
      passes,
      staging: settled,
      reads: reads.value,
      schedule,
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
      told,
    },
  };
}
