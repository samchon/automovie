import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { leadsOfRolling } from "../contact-resting/leadsOfRolling";
import { placeFinding } from "../finding-placing/placeFinding";
import { tellDelayRings } from "../finding-placing/tellDelayRings";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { isRated } from "../joint-keeping/isRated";
import { jointRows } from "../joint-keeping/jointRows";
import { listRates } from "../joint-keeping/listRates";
import type { ILeg } from "../leg-solving/ILeg";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { hasPassed } from "../moment-times/hasPassed";
import { prepareRoots } from "../root-carrying/prepareRoots";
import { momentKeys } from "../staging-opening/momentKeys";
import { silenceReading } from "../staging-opening/silenceReading";
import { strikesAt } from "../strike-resolving/strikesAt";
import { rigWeights } from "../target-solving/rigWeights";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import type { IWay } from "../way-playing/IWay";
import { freeWay } from "../way-playing/freeWay";
import { joinPasses } from "../way-playing/joinPasses";
import { passesOnWays } from "../way-playing/passesOnWays";
import { playWay } from "../way-playing/playWay";
import type { IAskedDuration } from "./IAskedDuration";
import type { ICut } from "./ICut";
import type { IFreeContact } from "./IFreeContact";
import { boundBanks } from "./boundBanks";
import { boundKeys } from "./boundKeys";
import { boundRateKeys } from "./boundRateKeys";
import { boundWays } from "./boundWays";
import { applyRidingSupports } from "./applyRidingSupports";
import { cutSchedule } from "./cutSchedule";
import { fastestNeed } from "./fastestNeed";
import { findFree } from "./findFree";
import { listFound } from "./listFound";
import { openContact } from "./openContact";
import { openMoments } from "./openMoments";
import { openedLocks } from "./openedLocks";
import { passedTimes } from "./passedTimes";
import { settleMoments } from "./settleMoments";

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
 * A pass that lasts as long as a frame needs for a way is known only when the paths and the bases are laid.
 * So the times are set a second time with what these tell.
 *
 * A contact with something that moves gets the earliest second that its bounds allow. Who goes there
 * waits for its target until a round has found where both meet.
 *
 * A path that cannot be played at its seconds is told and left out, and the times are set once more
 * without it, because it asks for none any more.
 *
 * An event and a choice that no leg has decided never come. What waits for one does not happen, and
 * the answer holds the staging as it is played without it. What has passed keeps its second to the
 * last bit. Where something that is in force is called off later, the seconds are those that hold as
 * if it were not, because the movement up to there knows nothing of it.
 *
 * @param props.state What earlier rounds have found.
 * @param props.leg What is decided when the leg begins. Absent, nothing ever is, and everything is
 *   planned at once with whatever calls it off.
 */
export function setTimes(props: ILegRead & {
  readonly passes: IPasses;
  readonly ways: readonly IWay[];
  readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
  readonly leg?: ILeg;
  readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
}): IAutoMovieStagingResult<ITimed> {
  return runSetTimes(props);
}

interface IPreparedTimes {
  readonly open: ReturnType<typeof openMoments> & Partial<ReturnType<typeof passedTimes>>;
  readonly keys: readonly string[];
  readonly begin: number;
  readonly unit: string;
  readonly limits: readonly IAskedDuration[];
  readonly weights: ReturnType<typeof rigWeights>;
}

function runSetTimes(
  props: ILegRead & {
    readonly passes: IPasses;
    readonly ways: readonly IWay[];
    readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
    readonly leg?: ILeg;
    readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
  },
  carried?: IPreparedTimes,
): IAutoMovieStagingResult<ITimed> {
  const { staging, ways, state, leg } = props;
  const { time: tolerance } = staging.staging.tolerance;
  const told: IPasses.IFinding[] = [];
  const passes: IPasses = {
    ...props.passes,
    tell: (finding) => told.push(finding),
  };
  let open: IPreparedTimes["open"];
  let keys: readonly string[];
  let begin: number;
  let unit: string;
  let limits: readonly IAskedDuration[];
  if (carried !== undefined) {
    ({ open, keys, begin, unit, limits } = carried);
  } else {
    const pending = openMoments(staging);
    keys = leg === undefined ? [] : momentKeys(staging);
    open = {
      ...pending,
      ...(leg === undefined ? {} : passedTimes(staging, leg, keys, pending.events)),
    };
    begin = leg === undefined || leg.by === null
      ? 0
      : keys.indexOf(leg.by);
    // A leg is named by what began it, never by its second, so an event that comes a little later keeps its records.
    unit = leg === undefined || leg.by === null
      ? staging.staging.id
      : `${staging.staging.id}/${leg.by}`;
    limits = [
      ...boundWays(staging, ways),
      ...boundKeys(passes, staging),
    ];
  }
  const declared: number = staging.durations.length;
  const found: readonly IAskedDuration[] = listFound(state);
  /** Whether the ways that decide how long passes last are read already. */
  const isRead: boolean = state.wanted.some(({ duration }) => {
    const { prefers }: IAutoMovieResolvedDuration = staging.durations[duration]!;
    return prefers !== null && typeof prefers === "object" && prefers.type === "way";
  });
  const round: string = `${unit}${found.length === 0
    ? ""
    : `/times/${found.at(-1)?.found ?? 0}`}${isRead ? "/ways" : ""}`;
  const solve = (part: string, bounds: readonly IAskedDuration[]): Times =>
    passes.solveTimes(`${round}${part}`, {
      ...open,
      durations: [
        ...staging.durations,
        ...bounds.map(({ bound }): IAutoMovieResolvedDuration => bound),
      ],
      declared,
      tolerance,
      wanted: state.wanted,
    });

  const first: Times = solve("", [...limits, ...found]);
  const initial = planOf(first);
  const bankPlayed: Map<
    number,
    {
      readonly way: IWay;
      readonly played: IPlayedWay;
      readonly findings: readonly IPasses.IFinding[];
    }
  > = new Map();
  const rateFindings: IPasses.IFinding[] = [];
  const { bounds: quicker, rates: initialRates } = boundRates(
    initial.staging,
    initial.plan.seconds,
  );
  const asked: readonly IAskedDuration[] = [...limits, ...quicker, ...found];
  const times: Times = quicker.length === 0 ? first : solve("/rates", asked);
  const { plan, cut, staging: playedAt } = times === first
    ? initial
    : planOf(times);
  const { seconds } = plan;
  const isShort = ({ bound: { from, to, least } }: IAskedDuration): boolean => seconds[to]! - seconds[from]! <
    least - tolerance;
  const unmet: ReadonlySet<IAskedDuration> = new Set(
    Array.from(plan.unmet).flatMap(
      (duration): readonly IAskedDuration[] => (duration < declared
        ? []
        : [asked[duration - declared]!]),
    ),
  );
  const short: readonly IAskedDuration[] = limits.filter(
    (one) => unmet.has(one) && isShort(one),
  );
  if (!times.success) tellContradictions(times);

  const withRides: IAutoMovieResolvedStaging = props.ridingSupports?.length
    ? applyRidingSupports(
        playedAt,
        plan.seconds,
        props.ridingSupports,
        passes,
      )
    : playedAt;
  const { staging: settled, schedule }: ICut = cutSchedule(
    passes,
    withRides,
    plan,
  );
  const isWhole: boolean =
    settled.statements.length === staging.statements.length &&
    settled.statements.every(
      ({ statement }, number) => statement === staging.statements[number]!.statement,
    );
  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = isWhole
    ? { success: true, value: props.reads }
    : passes.findReads(`${unit}/settled`, { staging: settled });
  if (!reads.success) return reads;

  const sameAsInitial: boolean =
    times === first &&
    settled.statements.every(
      (one, number) => one === initial.staging.statements[number],
    ) &&
    schedule.seconds.length === initial.plan.seconds.length &&
    schedule.seconds.every((sec, index) => sec === initial.plan.seconds[index]);
  const shortStatements: ReadonlySet<number> = new Set(
    short.map(({ statement }) => statement),
  );
  const failed: Map<number, readonly IPasses.IFinding[]> = new Map();
  const played: IPlayedWay[] = [];
  const approaches: Map<string, IAskedDuration> = new Map();
  for (const way of joinPasses(settled, ways, schedule.seconds)) {
    if (settled.statements[way.statement]!.statement.type !== "path") continue;
    const isWayShort: boolean = shortStatements.has(way.statement);
    const cachedBank =
      sameAsInitial && !isWayShort ? bankPlayed.get(way.statement) : undefined;
    if (cachedBank !== undefined && cachedBank.way === way) {
      for (const finding of cachedBank.findings)
        passes.tell(placeFinding(settled, way.statement, finding));
      played.push(cachedBank.played);
      if (cachedBank.played.joints?.length) boundPlayed(cachedBank.played);
      continue;
    }
    const one: IAutoMovieStagingResult<IPlayedWay> = playWay({
      passes: {
        ...passes,
        tell: (finding) =>
          passes.tell(placeFinding(settled, way.statement, finding)),
      },
      staging: settled,
      way: isWayShort ? freeWay(way) : way,
      seconds: schedule.seconds,
    });
    if (one.success) {
      played.push(one.value);
      if (one.value.joints?.length) boundPlayed(one.value);
    } else failed.set(way.statement, one.errors);
  }
  if (failed.size > 0) {
    // Each turn leaves out one path at least, so there are no more turns than paths.
    const rest: IAutoMovieStagingResult<ITimed> = runSetTimes({
      ...props,
      ...silenceReading(props.passes, props, new Set(failed.keys())),
      ways: ways.filter(({ statement }) => !failed.has(statement)),
    });
    if (rest.success)
      for (const [statement, errors] of failed)
        for (const error of errors)
          rest.value.passes.tell(placeFinding(staging, statement, error));
    return rest;
  }

  const holders: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]> = passes.readHolders(
    {
      staging: settled,
      schedule,
    },
  );
  if (!holders.success) return holders;
  const weights: IPreparedTimes["weights"] =
    carried !== undefined && settled.bodies === staging.bodies
      ? carried.weights
      : rigWeights();
  let rates: ReturnType<typeof listRates>;
  if (sameAsInitial) {
    for (const finding of rateFindings) passes.tell(finding);
    rates = initialRates;
  } else {
    rates = listRates(passes, settled, schedule.seconds);
  }
  const still: ITimed = prepareRoots({
    passes,
    staging: settled,
    impacts: strikesAt.prepare(),
    rated: isRated.prepare(),
    jointIndex: jointRows.prepare(),
    names: {},
    weights,
    reads: reads.value,
    ...(props.demand === undefined ? {} : { demand: props.demand }),
    schedule,
    begin,
    cut,
    curved: plan.curved,
    opened: leg === undefined ? new Map() : openedLocks(staging, leg.locks),
    ways: played,
    ...(approaches.size && { approaches }),
    rates,
    holders: holders.value,
    steps: [],
    requests: [],
    open: [],
    rolling: { layers: [], written: [], led: [] },
    tracks: [],
    hurried: Array.from(
      new Set(
        Array.from(plan.hurried, (duration) => asked[duration - declared]?.statement ?? -1).filter(
          (statement) => statement !== -1,
        ),
      ),
    ),
    told,
  });
  const contacts: readonly IFreeContact[] = findFree(still).map((statement) =>
    openContact(still, statement),
  );
  const isFound = ({ statement, open: { moment } }: IFreeContact): boolean =>
    state.durations.some(
      (one) => one.statement === statement && one.bound.to === moment,
    );
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches(
    {
      staging: settled,
      schedule,
      reads: reads.value,
      open: contacts.filter((one) => !isFound(one)).map((one) => one.open),
      ...(begin === 0 ? {} : { begin }),
    },
  );
  if (!steps.success) return steps;
  const ordered: ITimed = { ...still, steps: steps.value, open: contacts };
  tellDelayRings(ordered);
  // Who leads what rolls follows from everything else that is known by now.
  const value: ITimed = { ...ordered, rolling: leadsOfRolling(ordered) };
  /** What the reading of the ways could not prove. It holds for the round that is timed by it. */
  const unproven: IPasses.IFinding[] = [];
  const lasting: IPassState["wanted"] = isRead
    ? []
    : passesOnWays(value, (finding) => unproven.push(finding));
  if (lasting.length === 0) {
    unproven.forEach((finding) => passes.tell(finding));
    return {
      success: true,
      value: cut === null ? value : endAdditions(value, staging),
    };
  }
  const timed: IAutoMovieStagingResult<ITimed> = runSetTimes(
    {
      ...props,
      state: { ...state, wanted: [...state.wanted, ...lasting] },
    },
    { open, keys, begin, unit, limits, weights },
  );
  if (timed.success)
    unproven.forEach((finding) => timed.value.passes.tell(finding));
  return timed;

  /**
   * A joint played by a path needs no target solve. Its endpoint travel still
   * bounds the approach. The fitted clock can take longer to keep the whole path.
   */
  function boundPlayed({ way, joints }: IPlayedWay): void {
    if (way.path.pace.type !== "fastest" || way.marks.length > 0) return;
    const { course, start } = way.course;
    if (start.rate !== null) return;
    const end = course.type === "points"
      ? course.points.at(-1)?.velocity
      : undefined;
    if (end && (end.x !== 0 || end.y !== 0 || end.z !== 0)) return;
    const { from, to } = settled.statements[way.statement]!;
    if (schedule.seconds[to]! <= schedule.seconds[from]!) return;
    const name: string = `${from}/${to}`;
    for (const { body, coordinate, curve } of joints!) {
      const { times, coefficients } = curve;
      const last: number = times.length - 2;
      const distance: number = Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(
        coefficients, 4 * last, times[last + 1]! - times[last]!,
      ) - coefficients[0]!);
      if (distance === 0) continue;
      const { id, rig } = settled.bodies[body]!;
      const { speed, acceleration } = coordinateLimits(id, rig, coordinate);
      const need: ReturnType<typeof fastestNeed> = fastestNeed(
        distance,
        speed,
        acceleration,
      );
      if (!need || need.seconds <= (approaches.get(name)?.bound.least ??
        0))
        continue;
      approaches.set(name, {
        statement: way.statement,
        bound: {
          from,
          to,
          least: need.seconds,
          most: Infinity,
          prefers: null,
          statement: null,
          limit: need.limit,
        },
      });
    }
  }

  /** Both the seconds and the contacts must describe the same side of the next cut. */
  function planOf({ value }: Times): {
    readonly plan: AutoMovieKinematicsMomentTimes.IPlan;
    readonly cut: number | null;
    readonly staging: IAutoMovieResolvedStaging;
  } {
    const before = leg === undefined ? null : value.before;
    const plan: AutoMovieKinematicsMomentTimes.IPlan = before ?? value;
    const { seconds } = plan;
    const cut: number | null = before?.moment ?? null;
    // passBegin replays earlier decisions. nextCut orders the rest by second, then moment number.
    const taken = cut === null ? undefined : (moment: number): boolean =>
      hasPassed(open.past, moment) || seconds[moment]! < seconds[cut]! ||
      (seconds[moment] === seconds[cut] && moment < cut);
    return { plan, cut, staging: settleMoments(staging, seconds, taken) };
  }

  /** Bounds of what turns or changes too fast at some seconds. */
  function boundRates(
    at: IAutoMovieResolvedStaging,
    present: Float64Array,
  ): {
    readonly bounds: readonly IAskedDuration[];
    readonly rates: ReturnType<typeof listRates>;
  } {
    const lasting: readonly IWay[] = ways.filter(({ statement }) => {
      const { statement: path, from, to } = at.statements[statement]!;
      return path.type === "path" && present[to]! > present[from]!;
    });
    const rates: ReturnType<typeof listRates> = listRates(
      { tell: (finding) => rateFindings.push(finding) },
      at,
      present,
    );
    return {
      bounds: [
        ...boundBanks({
          passes,
          staging: at,
          seconds: present,
          ways: lasting,
          played: bankPlayed,
        }),
        // A rate that nothing states is told where it is laid.
        ...boundRateKeys(at, present, rates),
      ],
      rates,
    };
  }

  /**
   * Tell what the author has stated against each other, and which movement lacks time for its
   * limits. Each such movement is asked for once alone, because only then the ring names it.
   */
  function tellContradictions(
    answer: Extract<Times, { readonly success: false }>,
  ): void {
    const held: readonly IAskedDuration[] = asked.filter(
      (one) => !unmet.has(one),
    );
    const rest: Times = unmet.size === 0 ? answer : solve("/held", held);
    const stated: readonly IPasses.IFinding[] = rest.success ? [] : rest.errors;
    const known: ReadonlySet<string> = new Set(
      stated.map(({ reason }) => reason),
    );
    const isNew = ({ reason }: IPasses.IFinding): boolean => !known.has(reason);
    stated.forEach((finding) => passes.tell(finding));
    // A search that found no rest has no ring that another solve could name.
    answer.errors.filter((error) => error.kind !== "conflict" && isNew(error)).forEach(
      (finding) => passes.tell(finding),
    );
    for (const [index, one] of short.entries()) {
      const alone: Times = solve(`/short/${index}`, [...held, one]);
      if (alone.success) continue;
      alone.errors.filter(isNew).forEach((error) =>
        passes.tell(placeFinding(staging, one.statement, error)),
      );
    }
  }
}

type Times = ReturnType<IPasses["solveTimes"]>;

/**
 * A declared ramp fades before its known end. Give every reader of an addition
 * that end without shortening the plan that sets the clocks and contacts.
 * An undecided event or choice, and every moment waiting on it, has no second
 * and cannot end the ramp. A later leg can use the decision once it has come.
 */
function endAdditions(
  timed: ITimed,
  declared: IAutoMovieResolvedStaging,
): ITimed {
  const { staging, schedule: { seconds } } = timed;
  let statements: IAutoMovieResolvedStatement[] | undefined;
  for (const [index, one] of staging.statements.entries()) {
    if (one.statement.type !== "addition") continue;
    let to: number = one.to;
    for (const cut of declared.statements[index]!.cuts)
      if (seconds[cut]! < seconds[to]!) to = cut;
    if (to === one.to) continue;
    statements ??= [...staging.statements];
    statements[index] = { ...one, to };
  }
  return statements === undefined
    ? timed
    : prepareRoots({ ...timed, staging: { ...staging, statements } });
}
