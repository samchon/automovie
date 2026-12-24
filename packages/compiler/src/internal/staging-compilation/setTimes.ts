import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsHolderReading, AutoMovieKinematicsStretchOrder } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { ICut } from "./ICut";
import type { IFreeContact } from "./IFreeContact";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayedWay } from "./IPlayedWay";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { boundBanks } from "./boundBanks";
import { boundKeys } from "./boundKeys";
import { boundRateKeys } from "./boundRateKeys";
import { boundWays } from "./boundWays";
import { cutSchedule } from "./cutSchedule";
import { findFree } from "./findFree";
import { freeWay } from "./freeWay";
import { leadsOfRolling } from "./leadsOfRolling";
import { listFound } from "./listFound";
import { listRates } from "./listRates";
import { openContact } from "./openContact";
import { openMoments } from "./openMoments";
import { placeFinding } from "./placeFinding";
import { playWay } from "./playWay";
import { settleMoments } from "./settleMoments";

type Times = ReturnType<IPasses["solveTimes"]>;

/**
 * Give every moment its second, and every way its time.
 *
 * It is asked again when a round has found that some movement needs longer. The declared
 * durations stand first in the list, so their numbers are the same in every round.
 *
 * Stated seconds count before the limits of the rigs, and these before what the rounds have
 * found. The solve itself tells which bounds gave way, so nothing is tried one by one. A
 * movement that is given less time than its limits need is played in the time that it has, and
 * only such a one loses its limits.
 *
 * A stated speed at the end of a way gives way before a stated second does. Only a way whose
 * latest end contradicts the rest loses it, and every other one keeps its speed.
 *
 * Stated times that contradict each other by themselves have seconds all the same, with a finding
 * for each contradiction. What a round has found and a stated second forbids is not told here,
 * because the check of the finished curves names the limit that is passed.
 *
 * How fast a way banks, and how fast a rate changes, is known only at some seconds. So these are
 * set a second time where one of both needs longer.
 *
 * A contact with something that moves gets the earliest second that its bounds allow. Who goes there
 * waits for its target until a round has found where both meet.
 *
 * No event and no choice is judged yet, so their moments never come. What waits for one does
 * not happen, and the answer holds the staging as it is played without it.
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
  const { staging, ways, state } = props;
  const { time: tolerance } = staging.staging.tolerance;
  const told: IPasses.IFinding[] = [];
  const passes: IPasses = { ...props.passes, tell: (finding) => told.push(finding) };
  const open: ReturnType<typeof openMoments> = openMoments(staging);
  const declared: number = staging.durations.length;
  const found: readonly IAskedDuration[] = listFound(state);
  const round: string = found.length === 0 ? staging.staging.id : `${staging.staging.id}/times/${found.at(-1)?.found ?? 0}`;
  const solve = (part: string, bounds: readonly IAskedDuration[]): Times =>
    passes.solveTimes(`${round}${part}`, {
      ...open,
      durations: [...staging.durations, ...bounds.map(({ bound }): IAutoMovieResolvedDuration => bound)],
      declared,
      tolerance,
      wanted: state.wanted,
    });

  const limits: readonly IAskedDuration[] = [...boundWays(staging, ways), ...boundKeys(passes, staging)];
  const first: Times = solve("", [...limits, ...found]);
  const quicker: readonly IAskedDuration[] = boundRates(first.value.seconds);
  const asked: readonly IAskedDuration[] = [...limits, ...quicker, ...found];
  const times: Times = quicker.length === 0 ? first : solve("/rates", asked);
  const { seconds } = times.value;
  const isShort = ({ bound: { from, to, least } }: IAskedDuration): boolean => seconds[to]! - seconds[from]! < least - tolerance;
  const unmet: ReadonlySet<IAskedDuration> = new Set(
    Array.from(times.value.unmet).flatMap((duration): readonly IAskedDuration[] => (duration < declared ? [] : [asked[duration - declared]!])),
  );
  const short: readonly IAskedDuration[] = limits.filter((one) => unmet.has(one) && isShort(one));
  if (!times.success) tellContradictions(times);

  const { staging: settled, schedule }: ICut = cutSchedule(passes, settleMoments(staging, seconds), times.value);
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
      way: short.some(({ statement }) => statement === way.statement) ? freeWay(way) : way,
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
  const still: ITimed = {
    passes,
    staging: settled,
    reads: reads.value,
    schedule,
    ways: played,
    rates: listRates(passes, settled, schedule.seconds),
    holders: holders.value,
    steps: [],
    open: [],
    rolling: { layers: [], written: [], led: [] },
    tracks: [],
    hurried: Array.from(
      new Set(
        Array.from(times.value.hurried, (duration) => asked[duration - declared]?.statement ?? -1).filter((statement) => statement !== -1),
      ),
    ),
    told,
  };
  const contacts: readonly IFreeContact[] = findFree(still).map((statement) => openContact(still, statement));
  const isFound = ({ statement, open: { moment } }: IFreeContact): boolean =>
    state.durations.some((one) => one.statement === statement && one.bound.to === moment);
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging: settled,
    schedule,
    reads: reads.value,
    open: contacts.filter((one) => !isFound(one)).map((one) => one.open),
  });
  if (!steps.success) return steps;
  const ordered: ITimed = { ...still, steps: steps.value, open: contacts };
  // Who leads what rolls follows from everything else that is known by now.
  return { success: true, value: { ...ordered, rolling: leadsOfRolling(ordered) } };

  /** Bounds of what turns or changes too fast at some seconds. */
  function boundRates(present: Float64Array): readonly IAskedDuration[] {
    const at: IAutoMovieResolvedStaging = settleMoments(staging, present);
    const lasting: readonly IWay[] = ways.filter(({ statement }) => {
      const { statement: path, from, to } = at.statements[statement]!;
      return path.type === "path" && present[to]! > present[from]!;
    });
    return [
      ...boundBanks({ passes, staging: at, seconds: present, ways: lasting }),
      // A rate that nothing states is told where it is laid.
      ...boundRateKeys(at, present, listRates({ tell: () => undefined }, at, present)),
    ];
  }

  /**
   * Tell what the author has stated against each other, and which movement lacks time for its
   * limits. Each such movement is asked for once alone, because only then the ring names it.
   */
  function tellContradictions(answer: Extract<Times, { readonly success: false }>): void {
    const held: readonly IAskedDuration[] = asked.filter((one) => !unmet.has(one));
    const rest: Times = unmet.size === 0 ? answer : solve("/held", held);
    const stated: readonly IPasses.IFinding[] = rest.success ? [] : rest.errors;
    const known: ReadonlySet<string> = new Set(stated.map(({ reason }) => reason));
    const isNew = ({ reason }: IPasses.IFinding): boolean => !known.has(reason);
    stated.forEach(passes.tell);
    // A search that found no rest has no ring that another solve could name.
    answer.errors.filter((error) => error.kind !== "conflict" && isNew(error)).forEach(passes.tell);
    for (const [index, one] of short.entries()) {
      const alone: Times = solve(`/short/${index}`, [...held, one]);
      if (alone.success) continue;
      alone.errors.filter(isNew).forEach((error) => passes.tell(placeFinding(staging, one.statement, error)));
    }
  }
}
