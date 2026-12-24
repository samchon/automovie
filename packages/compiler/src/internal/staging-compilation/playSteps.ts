import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { ICorrected } from "./ICorrected";
import type { ILegAsked } from "./ILegAsked";
import type { ILook } from "./ILook";
import type { ILooseLeg } from "./ILooseLeg";
import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITimed } from "./ITimed";
import { beginChanged } from "./beginChanged";
import { bodiesOfRequest } from "./bodiesOfRequest";
import { boundApproaches } from "./boundApproaches";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { compareScores } from "./compareScores";
import { findLoaded } from "./findLoaded";
import { findingsOf } from "./findingsOf";
import { firstWay } from "./firstWay";
import { groundTracks } from "./groundTracks";
import { holdFindings } from "./holdFindings";
import { keepRests } from "./keepRests";
import { keepWork } from "./keepWork";
import { layBase } from "./layBase";
import { leadAround } from "./leadAround";
import { leadTargets } from "./leadTargets";
import { legsOfRuns } from "./legsOfRuns";
import { liftOverEdges } from "./liftOverEdges";
import { listRests } from "./listRests";
import { loadRuns } from "./loadRuns";
import { measureClearance } from "./measureClearance";
import { measureOutside } from "./measureOutside";
import { meetContacts } from "./meetContacts";
import { nameSwings } from "./nameSwings";
import { neededSteps } from "./neededSteps";
import { orderRequests } from "./orderRequests";
import { placeRests } from "./placeRests";
import { playMovement } from "./playMovement";
import { playRuns } from "./playRuns";
import { prepareSolids } from "./prepareSolids";
import { resumeMovement } from "./resumeMovement";
import { scoreMovement } from "./scoreMovement";
import { settleKept } from "./settleKept";
import { settleSeconds } from "./settleSeconds";
import { settleStep } from "./settleStep";
import { standBase } from "./standBase";
import { startBodies } from "./startBodies";
import { stretchTimes } from "./stretchTimes";
import { tellAt } from "./tellAt";
import { tellUnplaced } from "./tellUnplaced";
import { timeFlights } from "./timeFlights";
import { untestedCheck } from "./untestedCheck";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Work out the movement of all bodies at the seconds that are known.
 *
 * What is stated is laid once for all, and before it the frames that hang on the seconds alone.
 * Behind it the values are found that a statement keeps from a later moment. Then each step finishes
 * its bodies on what the steps before it have finished, so nothing is repeated until two bodies agree.
 *
 * Within a step the first way of each root that its mass will carry says where the touches
 * rest, and from then on they are held there. The poses at the targets come next. What leaves a
 * contact or comes to one is lifted between them, and what comes too near something is led around it. Then come the masses over the touches, and last the
 * joints that follow both.
 *
 * Before a step sets off, the bodies that a change begins in it get their state from those that end.
 * Then the second of each contact to which it goes is found from the finished movement of its target.
 *
 * When it is played from the begin of a leg on, everything finished stands in front, and each body
 * that begins there goes on from the place and the speed that it has. A step whose bodies all
 * go on needs no work, and neither does one that begins where the leg ends.
 *
 * Behind the bodies of a step run the loose things that wait for them. Where what these give back differs
 * from what a body was settled with by more than its balance may miss, the work goes back once to the
 * first step that moves such a body. The better one of both movements stays.
 *
 * A step that asks for other times ends the work at once. The later steps would stand on seconds
 * that no longer hold. The ways between its poses ask first, before its masses, and what its
 * corrected joints need asks after them. A flight asks with the ways, because its fall gives its time.
 *
 * It always gives a movement. A part of the work that finds nothing is told at its body, and the work goes
 * on with the movement as it was before that part.
 *
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
 *   movement asks for.
 * @param asked Where a leg goes on and how far it is needed, or `null` for a whole staging.
 */
export function playSteps(
  declared: ITimed,
  state: IPassState,
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
  asked: Pick<ILegAsked, "open" | "ends"> | null = null,
): IPlayedSteps | IRetimed {
  let timed: ITimed = { ...declared, tracks: groundTracks(declared) };
  let begun: ITimed = timed;
  const laid: ReturnType<typeof layBase> = layBase(timed);
  if (!laid.success) laid.errors.forEach(tellAt(timed.passes, []));
  const base = laid.success ? laid.value : standBase(timed);
  let movement: IMovement = {
    ...base,
    led: [],
    corrections: [],
    masses: [],
  };
  timed = valueOrBefore(
    timed.passes,
    [],
    orderRequests(timed, movement, state),
    timed,
  );
  begun =
    { ...begun, steps: timed.steps, requests: timed.requests, rolling: timed.rolling };
  // It compares the statements with those before the leg, so it is asked before any of them gets a number.
  const leg: IOpenedLeg | null = asked?.open(timed) ?? null;
  const isResumed: boolean = leg !== null && leg.finished !== null;
  if (leg !== null && isResumed) {
    timed = keepRests(timed, leg);
    movement = valueOrBefore(
      timed.passes,
      [],
      resumeMovement(timed, base, leg),
      movement,
    );
  }
  timed = settleKept(
    timed,
    movement,
    isResumed ? timed.schedule.seconds[timed.begin]! : -Infinity,
  );
  prepareSolids(timed).findings.forEach((finding) =>
    timed.passes.tell(finding),
  );
  let look: ILook | null = null;
  // The ways so far tell what pushes the bodies until their own step measures it again, and tells it then.
  movement = {
    ...movement,
    outside: measureOutside(holdFindings(timed).timed, movement, [...timed.staging.bodies.keys()], { ...movement.outside, loads: loadRuns(timed, movement, movement.runs).loads }),
  };
  // What a step tells goes with it where the work goes back behind it.
  const told: Parameters<IPasses["tell"]>[] = [];
  timed =
    { ...timed, passes: { ...timed.passes, tell: (...one) => told.push(one) } };
  const knots: ISolvedKnot[] = [];
  const held: IAutoMovieStagingHeld[] = [];
  const rounds: IAutoMovieStagingReportRound[] = [];
  const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  const done: Set<number> = new Set(
    timed.steps.flatMap(({ stretches, runs }, step) =>
      leg !== null && ![...stretches.map(({ body }) => body), ...runs.flatMap((
        { request },
      ) => Array.from(bodiesOfRequest(timed.requests[request]!)))].some((
        body,
      ) => leg.bodies.has(body))
        ? [step]
        : [],
    ),
  );
  /** The second from which on no work is needed. */
  const endOf = (): number => asked?.ends({ timed: { ...begun, tracks: timed.tracks }, movement, loose: legsOfRuns(timed, movement.runs, leg), done }) ??
    Infinity;
  let end: number = endOf();
  /** What pushed the bodies when each step settled them. */
  const known: (IMovement["outside"] | undefined)[] = [];
  /** How to go back to the begin of each step. */
  const marks: Map<number, () => void> = new Map();
  /** The movement before the work went back for the runs of a step, or `null` once both were compared. */
  const earlier: Map<number, { readonly timed: ITimed; readonly movement: IMovement; readonly restore: () => void } | null> = new Map();
  const keep = (): (() => void) => {
    const before = { timed, begun, movement, look, end };
    const restore: () => void = keepWork(
      [knots, held, rounds, assumed, told, known],
      [done],
    );
    return () => {
      ({ timed, begun, movement, look, end } = before);
      restore();
    };
  };
  /** Run what waits for a step, and tell behind which step the work goes on. */
  const finish = (step: number): number => {
    known[step] = movement.outside;
    movement = playRuns(timed, movement, step, leg);
    done.add(step);
    end = endOf();
    if (timed.steps[step]!.runs.length === 0) return step;
    let loaded: ReturnType<typeof findLoaded> = findLoaded(
      timed,
      known,
      movement.outside,
    );
    const older = earlier.get(step);
    if (older === undefined && loaded !== null) {
      earlier.set(step, { timed, movement, restore: keep() });
      const { loads } = movement.outside;
      marks.get(loaded.step)!();
      movement = { ...movement, outside: { ...movement.outside, loads } };
      return loaded.step - 1;
    }
    if (older) {
      earlier.set(step, null);
      // Both are judged with one list of loads, that of the first run. A better one by other loads would be none.
      const judge = (
        one: { readonly timed: ITimed; readonly movement: IMovement },
      ): ReturnType<typeof checkMovement> =>
        checkMovement(
          one.timed,
          {
            ...one.movement,
            outside: {
              ...one.movement.outside,
              loads: older.movement.outside.loads,
            },
          },
          null,
          null,
        );
      const [first, second]: readonly [ReturnType<typeof checkMovement>, ReturnType<typeof checkMovement>] = [
        judge(older),
        judge({ timed, movement }),
      ];
      // A movement that nobody could judge is no better one.
      for (const one of [first, second])
        findingsOf(one).forEach((finding) => timed.passes.tell(finding));
      if (
        first.success &&
        second.success &&
        compareScores(scoreMovement(timed.staging, first.value.checked), scoreMovement(timed.staging, second.value.checked)) <
        0
      ) {
        older.restore();
        loaded = findLoaded(timed, known, movement.outside);
      }
    }
    if (loaded !== null)
      rounds.push({
        work: "load", bodies: loaded.bodies.map((body) => timed.staging.bodies[body]!.id), interval: loaded.interval,
        rounds: 1, remains: { value: loaded.off, unit: "m" },
      });
    return step;
  };
  /** What a part of a step has made, or what was there before it. */
  const madeOr = <Value>(
    step: number,
    answer: IAutoMovieStagingResult<Value, unknown>,
    before: Value,
  ): Value =>
    valueOrBefore(
      timed.passes,
      ["bodies", timed.steps[step]!.stretches[0]!.body],
      answer,
      before,
    );
  for (let step: number = 0; step < timed.steps.length; ++step) {
    if (done.has(step) || !neededSteps(timed, end).has(step)) continue;
    marks.set(step, keep());
    if (timed.steps[step]!.stretches.length === 0) {
      step = finish(step);
      continue;
    }
    const changed = madeOr(step, beginChanged(timed, movement, step, leg), {
      timed,
      movement,
      starts: new Map(),
    });
    ({ timed, movement } = changed);
    begun = startBodies(begun, changed.starts);
    if (solve !== null) {
      const meeting: ReturnType<typeof meetContacts> = meetContacts(
        timed,
        state,
        step,
        movement,
        solve,
      );
      if (meeting.next !== null) return meeting.next;
      rounds.push(...meeting.rounds);
    }
    movement = madeOr(step, firstWay(timed, movement, step), movement);
    const rested: ITimed = madeOr(step, placeRests(timed, movement, step), timed);
    // A held thing hangs on the numbers that were chosen just now.
    if (rested !== timed)
      movement = madeOr(step, playMovement(rested, movement), movement);
    timed = rested;

    const led: ReturnType<typeof leadTargets> = leadTargets(
      timed,
      movement,
      step,
    );
    const { targets, plans, renew } = led;
    ({ timed } = led);
    tellUnplaced(timed, step, targets);
    const bounds: readonly IAskedDuration[] = madeOr(
      step,
      boundApproaches(timed, led.movement, targets, plans),
      [],
    );
    const lifts: ReturnType<typeof liftOverEdges> = liftOverEdges(
      timed,
      led.movement,
      step,
    );
    findingsOf(lifts).forEach((finding) => timed.passes.tell(finding));
    const lifted: IMovement =
      lifts.value.length === 0
        ? led.movement
        : madeOr(
            step,
            playMovement(timed, {
              ...led.movement,
              corrections: [...led.movement.corrections, ...lifts.value],
            }),
            led.movement,
          );
    const around: IMovement = madeOr(
      step,
      leadAround(timed, lifted, step, []),
      lifted,
    );
    // At seconds that stand no flight can ask for others.
    const flights: ReturnType<typeof timeFlights> = solve === null
      ? { success: true, value: [] }
      : timeFlights(timed, around.pieces, step);
    findingsOf(flights).forEach((finding) => timed.passes.tell(finding));
    const settled: IRetiming = madeOr(
      step,
      settleSeconds(
        timed,
        state,
        step,
        around.pieces,
        [...bounds, ...flights.value],
        solve,
      ),
      { next: null, rounds: [] },
    );
    if (settled.next !== null) return settled.next;
    // Without its corrections a step plays the ways through its targets.
    const corrected: IStepEnd | IRetimed = madeOr<IStepEnd | IRetimed>(
      step,
      settleStep(
        timed,
        lifted,
        around,
        step,
        targets,
        (violations) => stretchTimes(timed, state, step, violations, solve),
        renew,
      ),
      {
        type: "settled",
        timed,
        movement: around,
        look: null,
        works: [],
        held: [],
        rounds: [],
      },
    );
    if (corrected.type === "again") return corrected;
    ({ timed, movement, look } = corrected);
    const solved: readonly ISolvedKnot[] = corrected.works.flatMap(
      (work) => work.knots,
    );
    // A pose that was solved again says itself what stood against a statement.
    const played: readonly ISolvedKnot[] = [
      ...targets.map(({ knot }) => knot).filter((knot) => !solved.some((one) => one.second === knot.second)),
      ...solved,
    ];
    knots.push(...played);
    held.push(...corrected.held);
    rounds.push(...settled.rounds, ...corrected.rounds);
    assumed.push(
      ...led.assumed,
      ...nameSwings(timed, corrected.works),
      ...played.flatMap(({ second, unsteady }) =>
        unsteady.map(({ statement, moved, firm }) => ({ statement, what: { type: "unsteady" as const, second, moved, firm } })),
      ),
    );
    step = finish(step);
  }
  // Each step looks only at its own pairs and at the frames that its own additions move.
  const isWhole = ({ pieces, wanted: known }: ILook): boolean =>
    pieces === movement.pieces &&
    timed.steps.length <= 1 &&
    movement.moved.every(({ wanted }) =>
      wanted.every((one) => known.includes(one)),
    );
  const judge = (): Pick<ILook, "checked" | "distances"> => {
    const only: ReturnType<typeof checkMovement> = checkMovement(
      timed,
      movement,
      null,
      look,
      movement.moved,
    );
    if (only.success) return only.value;
    only.errors.forEach(tellAt(timed.passes, []));
    return {
      checked: untestedCheck(timed),
      distances: measureClearance(timed, movement, null, null).value!,
    };
  };
  const { checked, distances } =
    look !== null && isWhole(look) ? look : judge();
  movement.added.findings.forEach((finding) => timed.passes.tell(finding));
  movement.slips.forEach((finding) => timed.passes.tell(finding));
  held.push(...collectHeld(knots));
  held.sort((a, b) => a.second - b.second || a.statement - b.statement);
  told.forEach((one) => declared.passes.tell(...one));
  return {
    type: "played",
    timed: begun,
    movement: { ...movement, rests: listRests(begun.staging, timed.staging) },
    tracks: timed.tracks,
    checked,
    held,
    rounds,
    assumed,
    done,
    loose: legsOfRuns(timed, movement.runs, leg),
    distances,
  };
}

/** The end of a step, also of one whose corrections found nothing. */
interface IStepEnd extends Pick<ICorrected, "movement" | "works" | "rounds"> {
  readonly type: "settled";

  /** The staging as it was solved for this movement. */
  readonly timed: ITimed;

  /** The last look at it, or `null` when nobody has looked. */
  readonly look: ILook | null;

  /** What stood against its statements. */
  readonly held: readonly IAutoMovieStagingHeld[];
}

/** What the steps give at their seconds, with the staging that they have played. */
interface IPlayedSteps extends IPlayed {
  /**
   * The staging at its seconds, before any contact has got its place. It is another one than was
   * handed over only where a change has begun a body, which starts in the world then.
   */
  readonly timed: ITimed;

  /**
   * Numbers of the steps that need no more work: those that were played, and those whose bodies all
   * go on from before. The others begin where the leg ends.
   */
  readonly done: ReadonlySet<number>;

  /** Every request of loose things with its runs in this leg. */
  readonly loose: readonly ILooseLeg[];

  /** The distances that the last look has heard. */
  readonly distances: ILook["distances"];
}
