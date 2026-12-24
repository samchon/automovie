import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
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
import type { IWorlds } from "./IWorlds";
import { beginChanged } from "./beginChanged";
import { bodiesOfRequest } from "./bodiesOfRequest";
import { boundApproaches } from "./boundApproaches";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { compareScores } from "./compareScores";
import { findLoaded } from "./findLoaded";
import { findingsOf } from "./findingsOf";
import { firstWay } from "./firstWay";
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
import { stagingFinding } from "./stagingFinding";
import { startBodies } from "./startBodies";
import { stretchTimes } from "./stretchTimes";
import { tellUnplaced } from "./tellUnplaced";
import { timeFlights } from "./timeFlights";
import { trackWorlds } from "./trackWorlds";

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
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
 *   movement asks for.
 * @param inside The movements without some statements that this one belongs to, with where it begins.
 *   `null` for a whole staging, which asks for its own.
 */
export function playSteps(
  declared: ITimed,
  state: IPassState,
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
  inside: Omit<IWorlds, "play"> | null = null,
): IAutoMovieStagingResult<IPlayedSteps | IRetimed> {
  const tracked: IAutoMovieStagingResult<ITimed> = trackWorlds(declared, {
    ...(inside ?? { passes: declared.passes, silent: new Set(), played: new Map() }),
    play: playInside,
  });
  if (!tracked.success) return tracked;
  let timed: ITimed = tracked.value;
  let begun: ITimed = tracked.value;
  const base: ReturnType<typeof layBase> = layBase(timed);
  if (!base.success) return base;
  let movement: IMovement = {
    ...base.value,
    led: [],
    corrections: [],
    masses: [],
  };
  const grouped: IAutoMovieStagingResult<ITimed> = orderRequests(
    timed,
    movement,
    state,
  );
  if (!grouped.success) return grouped;
  timed = grouped.value;
  begun =
    { ...begun, steps: timed.steps, requests: timed.requests, rolling: timed.rolling };
  const begin: IWorlds["begin"] = inside?.begin;
  // It compares the statements with those before the leg, so it is asked before any of them gets a number.
  const leg: IAutoMovieStagingResult<IOpenedLeg | null> = begin?.open(timed) ??
    { success: true, value: null };
  if (!leg.success) return leg;
  const isResumed: boolean = leg.value !== null && leg.value.finished !== null;
  if (isResumed) {
    timed = keepRests(timed, leg.value!);
    const resumed: IAutoMovieStagingResult<IMovement> = resumeMovement(
      timed,
      base.value,
      leg.value!,
    );
    if (!resumed.success) return resumed;
    movement = resumed.value;
  }
  const settledValues: IAutoMovieStagingResult<ITimed> = settleKept(
    timed,
    movement,
    isResumed ? timed.schedule.seconds[timed.begin]! : -Infinity,
  );
  if (!settledValues.success) return settledValues;
  timed = settledValues.value;
  prepareSolids(timed).findings.forEach((finding) =>
    timed.passes.tell(finding),
  );
  let look: ILook | null = null;
  // The ways so far tell what pushes the bodies until their own step measures it again, and tells it then.
  movement = {
    ...movement,
    outside: measureOutside(holdFindings(timed).timed, movement.pieces, [...timed.staging.bodies.keys()], { ...movement.outside, loads: loadRuns(timed, movement, movement.runs).loads }),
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
      leg.value !== null && ![...stretches.map(({ body }) => body), ...runs.flatMap((
        { request },
      ) => Array.from(bodiesOfRequest(timed.requests[request]!)))].some((
        body,
      ) => leg.value!.bodies.has(body))
        ? [step]
        : [],
    ),
  );
  /** The second from which on no work is needed. */
  const endOf = (): number => begin?.ends({ timed: { ...begun, tracks: timed.tracks }, movement, loose: legsOfRuns(timed, movement.runs, leg.value), done }) ??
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
  const finish = (step: number): IAutoMovieStagingResult<number> => {
    known[step] = movement.outside;
    const ran: IAutoMovieStagingResult<IMovement> = playRuns(
      timed,
      movement,
      step,
      leg.value,
    );
    if (!ran.success) return ran;
    movement = ran.value;
    done.add(step);
    end = endOf();
    if (timed.steps[step]!.runs.length === 0)
      return { success: true, value: step };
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
      return { success: true, value: loaded.step - 1 };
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
      if (!first.success) return first;
      if (!second.success) return second;
      if (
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
    return { success: true, value: step };
  };
  for (let step: number = 0; step < timed.steps.length; ++step) {
    if (done.has(step) || !neededSteps(timed, end).has(step)) continue;
    marks.set(step, keep());
    if (timed.steps[step]!.stretches.length === 0) {
      const alone: IAutoMovieStagingResult<number> = finish(step);
      if (!alone.success) return alone;
      step = alone.value;
      continue;
    }
    const changed: ReturnType<typeof beginChanged> = beginChanged(
      timed,
      movement,
      step,
      leg.value,
    );
    if (!changed.success) return changed;
    ({ timed, movement } = changed.value);
    begun = startBodies(begun, changed.value.starts);
    if (solve !== null) {
      const meeting: ReturnType<typeof meetContacts> = meetContacts(
        timed,
        state,
        step,
        movement,
        solve,
      );
      if (meeting.next !== null) return { success: true, value: meeting.next };
      rounds.push(...meeting.rounds);
    }
    const opened: IAutoMovieStagingResult<IMovement> = firstWay(
      timed,
      movement,
      step,
    );
    if (!opened.success) return opened;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(
      timed,
      opened.value,
      step,
    );
    if (!rested.success) return rested;
    if (rested.value !== timed) {
      // A held thing hangs on the numbers that were chosen just now.
      const kept: IAutoMovieStagingResult<IMovement> = playMovement(
        rested.value,
        opened.value,
      );
      if (!kept.success) return kept;
      movement = kept.value;
    } else movement = opened.value;
    timed = rested.value;

    const led: ReturnType<typeof leadTargets> = leadTargets(
      timed,
      movement,
      step,
    );
    if (!led.success) return led;
    const { targets, plans, renew } = led.value;
    ({ timed } = led.value);
    tellUnplaced(timed, step, targets);
    const bounds: IAutoMovieStagingResult<readonly IAskedDuration[]> = boundApproaches(
      timed,
      led.value.movement,
      targets,
      plans,
    );
    if (!bounds.success) return bounds;
    const lifts: ReturnType<typeof liftOverEdges> = liftOverEdges(
      timed,
      led.value.movement,
      step,
    );
    findingsOf(lifts).forEach((finding) => timed.passes.tell(finding));
    const lifted: IAutoMovieStagingResult<IMovement> =
      lifts.value.length === 0
        ? { success: true, value: led.value.movement }
        : playMovement(timed, {
            ...led.value.movement,
            corrections: [...led.value.movement.corrections, ...lifts.value],
          });
    if (!lifted.success) return lifted;
    const around: IAutoMovieStagingResult<IMovement> = leadAround(
      timed,
      lifted.value,
      step,
      [],
    );
    if (!around.success) return around;
    // At seconds that stand no flight can ask for others.
    const flights: ReturnType<typeof timeFlights> = solve === null
      ? { success: true, value: [] }
      : timeFlights(timed, around.value.pieces, step);
    findingsOf(flights).forEach((finding) => timed.passes.tell(finding));
    const settled: IAutoMovieStagingResult<IRetiming> = settleSeconds(
      timed,
      state,
      step,
      around.value.pieces,
      [...bounds.value, ...flights.value],
      solve,
    );
    if (!settled.success) return settled;
    if (settled.value.next !== null)
      return { success: true, value: settled.value.next };
    const corrected: ReturnType<typeof settleStep> = settleStep(
      timed,
      lifted.value,
      around.value,
      step,
      targets,
      (violations) => stretchTimes(timed, state, step, violations, solve),
      renew,
    );
    if (!corrected.success) return corrected;
    if (corrected.value.type === "again")
      return { success: true, value: corrected.value };
    ({ timed, movement, look } = corrected.value);
    const solved: readonly ISolvedKnot[] = corrected.value.works.flatMap(
      (work) => work.knots,
    );
    // A pose that was solved again says itself what stood against a statement.
    const played: readonly ISolvedKnot[] = [
      ...targets.map(({ knot }) => knot).filter((knot) => !solved.some((one) => one.second === knot.second)),
      ...solved,
    ];
    knots.push(...played);
    held.push(...corrected.value.held);
    rounds.push(...settled.value.rounds, ...corrected.value.rounds);
    assumed.push(
      ...led.value.assumed,
      ...nameSwings(timed, corrected.value.works),
      ...played.flatMap(({ second, unsteady }) =>
        unsteady.map(({ statement, moved, firm }) => ({ statement, what: { type: "unsteady" as const, second, moved, firm } })),
      ),
    );
    const finished: IAutoMovieStagingResult<number> = finish(step);
    if (!finished.success) return finished;
    step = finished.value;
  }
  // Each step looks only at its own pairs and at the frames that its own additions move.
  if (
    look === null ||
    look.pieces !== movement.pieces ||
    timed.steps.length > 1 ||
    movement.moved.some((
    { wanted },
  ) => wanted.some((
    one,
  ) => !look!.wanted.includes(one)))
  ) {
    const only: ReturnType<typeof checkMovement> = checkMovement(
      timed,
      movement,
      null,
      look,
      movement.moved,
    );
    if (!only.success) return only;
    look = only.value;
  }
  movement.added.findings.forEach((finding) => timed.passes.tell(finding));
  movement.slips.forEach((finding) => timed.passes.tell(finding));
  held.push(...collectHeld(knots));
  held.sort((a, b) => a.second - b.second || a.statement - b.statement);
  told.forEach((one) => declared.passes.tell(...one));
  return {
    success: true,
    value: {
      type: "played",
      timed: begun,
      movement: { ...movement, rests: listRests(begun.staging, timed.staging) },
      tracks: timed.tracks,
      checked: look.checked,
      held,
      rounds,
      assumed,
      done,
      loose: legsOfRuns(timed, movement.runs, leg.value),
      distances: look.distances,
    },
  };
}

/** What the steps give at their seconds, with the staging that they have played. */
interface IPlayedSteps extends IPlayed {
  /**
   * The staging at its seconds, before any contact has got its place. It is another one than was
   * handed over only where a frame is read from the played movement, because the one that it asks for
   * cannot be played, and where a change has begun a body, which starts in the world then.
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

/** Play a movement that only frames are read from, at the seconds that it has. */
function playInside(
  own: ITimed,
  worlds: IWorlds,
): IAutoMovieStagingResult<IPlayedSteps> {
  const { begin, ...rest } = worlds;
  const played: ReturnType<typeof playSteps> = playSteps(
    own,
    { durations: [], limits: new Map(), wanted: [], counts: new Map() },
    null,
    {
      ...rest,
      ...(begin === undefined ? {} : { begin: begin.beside(worlds.silent) }),
    },
  );
  if (!played.success) return played;
  const { value } = played;
  if (value.type === "played") return { success: true, value };
  return {
    success: false,
    value: null,
    errors: [stagingFinding({
      kind: "missed",
      segments: [],
      value: null,
      expected: "A movement at the seconds that stand",
      reason: "It asked for other seconds although they stand.",
      fix: "Report this staging. The engine is at fault and not the statement.",
    })],
  };
}
