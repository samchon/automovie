import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { bindClearances } from "../clearance-measuring/bindClearances";
import { bindSurfaces } from "../contact-resting/bindSurfaces";
import { holdSunk } from "../contact-resting/holdSunk";
import { keepRests } from "../contact-resting/keepRests";
import { listRests } from "../contact-resting/listRests";
import { meetContacts } from "../contact-resting/meetContacts";
import { placeRests } from "../contact-resting/placeRests";
import { sinkContacts } from "../contact-resting/sinkContacts";
import type { ILedAround } from "../edge-passing/ILedAround";
import { leadAround } from "../edge-passing/leadAround";
import { liftOverEdges } from "../edge-passing/liftOverEdges";
import { measureClearance } from "../edge-passing/measureClearance";
import { needsSolids } from "../edge-passing/needsSolids";
import { prepareSolids } from "../edge-passing/prepareSolids";
import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { tellAt } from "../finding-placing/tellAt";
import type { IKeptFlight } from "../flight-timing/IKeptFlight";
import { timeFlights } from "../flight-timing/timeFlights";
import { bindStarts } from "../frame-moving/bindStarts";
import { groundTracks } from "../frame-moving/groundTracks";
import { bindChecks } from "../least-work/bindChecks";
import type { ILooseLeg } from "../loose-running/ILooseLeg";
import { bodiesOfRequest } from "../loose-running/bodiesOfRequest";
import { findLoaded } from "../loose-running/findLoaded";
import { legsOfRuns } from "../loose-running/legsOfRuns";
import { loadRuns } from "../loose-running/loadRuns";
import { playRuns } from "../loose-running/playRuns";
import { hearMasses } from "../mass-leading/hearMasses";
import { measureOutside } from "../outside-influence/measureOutside";
import { standBase } from "../piece-joining/standBase";
import { layBase } from "../root-carrying/layBase";
import { prepareRoots } from "../root-carrying/prepareRoots";
import { rootSections } from "../root-carrying/rootSections";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { boundApproaches } from "../schedule-setting/boundApproaches";
import { stretchTimes } from "../schedule-setting/stretchTimes";
import { bindOrder } from "../solve-order/bindOrder";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSwings } from "../span-correcting/nameSwings";
import { strikesAt } from "../strike-resolving/strikesAt";
import { bindPoses } from "../target-solving/bindPoses";
import { leadTargets } from "../target-solving/leadTargets";
import { prepareTargetBodies } from "../target-solving/prepareTargetBodies";
import { prepareTargetTimes } from "../target-solving/prepareTargetTimes";
import { recallPoses } from "../target-solving/recallPoses";
import { carryBaseWays } from "../way-playing/carryBaseWays";
import type { ICorrected } from "./ICorrected";
import type { ILegAsked } from "./ILegAsked";
import type { ILook } from "./ILook";
import type { ILooked } from "./ILooked";
import type { ILooks } from "./ILooks";
import type { IMovement } from "./IMovement";
import type { IMovementScore } from "./IMovementScore";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { ITimed } from "./ITimed";
import { beginChanged } from "./beginChanged";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { compareScores } from "./compareScores";
import { findReached } from "./findReached";
import { firstWay } from "./firstWay";
import { holdFindings } from "./holdFindings";
import { moveRound } from "./moveRound";
import { neededSteps } from "./neededSteps";
import { orderRequests } from "./orderRequests";
import { playMovement } from "./playMovement";
import { prepareStepInputs } from "./prepareStepInputs";
import { replayLoads } from "./replayLoads";
import { restoreStep } from "./restoreStep";
import { resumeMovement } from "./resumeMovement";
import { scoreMovement } from "./scoreMovement";
import { settleKept } from "./settleKept";
import { settleSeconds } from "./settleSeconds";
import { settleStep } from "./settleStep";
import { startBodies } from "./startBodies";
import { tellUnprovedContacts } from "./tellUnprovedContacts";
import { tellUnplaced } from "./tellUnplaced";
import { untestedCheck } from "./untestedCheck";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Work out the movement of all bodies at the seconds that are known.
 *
 * What is stated is laid once for all, and before it the frames that hang on the seconds alone.
 * Behind it the values are found that a statement keeps from a later moment. Then each step finishes
 * its bodies on what the steps before it have finished, so nothing is repeated until two bodies agree.
 * How deep a contact goes into matter that gives way is read once before them, from the weight on it, and
 * is held from then on like a stated number.
 *
 * Within a step the first way of each root that its mass will carry says where the touches
 * rest, and from then on they are held there. The poses at the targets come next. What leaves a
 * contact or comes to one is lifted between them, and what comes too near something is led around it. Then come the masses over the touches, and last the
 * joints that follow both. Where a mass goes beside the pose that gives its root a place, the poses are found once more
 * with the mass where it is, because no joint lies between a root and its place.
 *
 * Before a step sets off, the bodies that a change begins in it get their state from those that end.
 * Then the second of each contact to which it goes is found from the finished movement of its target.
 *
 * When it is played from the begin of a leg on, everything finished stands in front, and each body
 * that begins there goes on from the place and the speed that it has. A step whose bodies all
 * go on needs no work, and neither does one that begins where the leg ends.
 *
 * Behind the bodies of a step run the loose things that wait for them. Where these push a body by more
 * than its balance may miss and its step did not know of it, this step and all behind it are played once more
 * with these loads. A step whose bodies go on ways of their own and stand under these loads reads none of
 * them, so it stays. The better one of both movements stays, and what its bodies did not count is told.
 *
 * A step that asks for other times ends the work at once. The later steps would stand on seconds
 * that no longer hold. The ways between its poses ask first, before its masses, and what its
 * corrected joints need asks after them. A flight asks with the ways, because its fall gives its time.
 *
 * A finished movement that has led a body to something loose that ran without it, or has drawn something loose out
 * to what it did not know of, is played again too, at the same seconds and with both together.
 *
 * It always gives a movement. A part of the work that finds nothing is told at its body, and the work goes
 * on with the movement as it was before that part.
 *
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
 *   movement asks for.
 * @param asked Where a leg goes on and how far it is needed, or `null` for a whole staging.
 * @param before What the play before has seen, at other seconds or with other touches, or `null`.
 * @param beside What another play has seen at each place, such as the one before an edit. The answer has the same bits
 *   with it. Its bodies and statements need the same numbers.
 */
export function playSteps(
  declared: ITimed,
  state: IPassState,
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
  asked: Pick<ILegAsked, "open" | "ends"> | null = null,
  before: ILooked | null = null,
  beside?: ILooks,
  besideClearances?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>,
): IPlayedSteps | IRetimed {
  const { checkBase, enter: enterCheck, looks, setKeptBodies }: ReturnType<typeof bindChecks> = bindChecks(
    declared.passes,
    beside,
  );
  const {
    measureClearances,
    readClearances,
    clearances,
    enterClearance,
  } = bindClearances(declared.passes, besideClearances);
  const enter = (name: string): void => {
    enterCheck(name);
    enterClearance(name);
  };
  let replay: ReturnType<typeof replayLoads> | undefined;
  // Rests, starts and strikes change frames and never the moments of a statement, so both plays share the sweep.
  let targetTimes: prepareTargetTimes.ITimes | undefined;
  const independent = new Map<number, {
    readonly before: IMark;
    readonly after: IMovement;
    readonly played: readonly ISolvedKnot[];
    readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
  }>();
  const poses = bindPoses({
    ...declared.passes,
    solvePose: (unit, props) =>
      (replay?.solvePose ?? declared.passes.solvePose)(unit, props),
  });
  // All steps speak of one staging at one set of seconds, so what hangs on these alone is prepared once.
  let timed: ITimed = {
    ...declared,
    // Rebuild local root motion for this edition and its own seconds.
    ...(declared.ways.some((way) => way.carried) && {
      ways: declared.ways.map(({ carried: _carried, ...way }) => way),
    }),
    targetBodies: prepareTargetBodies(),
    passes: {
      ...declared.passes,
      measureClearances,
      readClearances,
      ...recallPoses(poses, declared.replay),
      isTied: poses.isTied,
      checkBase,
      ...bindSurfaces(declared.passes),
      ...bindStarts(declared.passes),
      orderSolve: (declared.passes.bindOrder ?? bindOrder)(),
    },
  };
  timed = { ...timed, tracks: groundTracks(timed) };
  const laid: ReturnType<typeof layBase> = layBase(timed);
  if (!laid.success) laid.errors.forEach(tellAt(timed.passes, []));
  const base = laid.success ? laid.value : standBase(timed);
  if (laid.success) {
    const carried = carryBaseWays(timed, laid.value.stated);
    if (carried.ways !== declared.ways) timed = prepareRoots(carried);
  }
  let begun: ITimed = timed;
  let movement: IMovement = {
    ...base,
    led: [],
    corrections: [],
    masses: [],
  };
  const unordered: ITimed = timed;
  const { pieces: laidPieces } = movement;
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
    if (leg.moment === 0) {
      const keptBodies = new Set<number>();
      for (let body: number = 0; body < timed.staging.bodies.length; ++body)
        if (!leg.bodies.has(body)) keptBodies.add(body);
      setKeptBodies(keptBodies);
    }
    timed = keepRests(timed, leg);
    movement = valueOrBefore(
      timed.passes,
      [],
      resumeMovement(timed, base, leg),
      movement,
    );
  } else if (rootSections(timed, true).some(({ body, holder, interval }) =>
    holder !== -1 || interval.start !== timed.schedule.seconds[timed.staging.bodies[body]!.from],
  )) {
    // A first target must see the same incoming place at a handover as
    // a replay. The raw base used to order requests still has two places.
    movement = valueOrBefore(timed.passes, [], playMovement(timed, movement), movement);
  }
  // Group only complete independent stretches. A resumed or partial play
  // needs the original plan to select which stretches to visit.
  const keyed: boolean = !isResumed && timed.demand === undefined && timed.begin === 0 &&
    timed.cut === null && timed.staging.staging.clearance === null &&
    timed.staging.statements.every(({ statement }) =>
      statement.type === "instant" || (statement.type === "base" && statement.pace.type === "keyed")) &&
    timed.steps.every(({ after, runs, stretches }) => after.length === 0 && runs.length === 0 &&
      stretches.every(({ from, to }) => from === 0 && to === 1));
  const fixed: boolean = keyed && timed.staging.bodies.every((body) => body.fixed);
  const joinFixed: boolean = fixed && timed.steps.length > 1;
  const bases = keyed && laid.success && timed.requests.length === 0 &&
    timed.open.length === 0 && !timed.touches?.length && !timed.struck?.size &&
    timed.ways.length === 0 && timed.rates.length === 0 && timed.tracks.length === 0 &&
    timed.curved.length === 0 && state.wanted.length === 0 &&
    timed.passes.canPlayBase?.(timed.staging, declared.passes.checkBase) === true && strikesAt(timed).size === 0
    ? baseSteps(timed, fixed)
    : null;
  const baseOnly: boolean = bases?.complete === true;
  // Independent movers can share the laid curves but each keeps its own
  // correction rounds and duration key. Only inert neighbours join a mover.
  const actorStep: number = baseOnly && !bases?.distances && bases?.owners.size === 1 && timed.steps.length > 1
    ? bases.owners.values().next().value!
    : -1;
  const isJoined: boolean = joinFixed || actorStep >= 0;
  if (isJoined)
    timed = { ...timed, steps: [{
      stretches: timed.steps.flatMap((step) => step.stretches),
      runs: [],
      after: new Int32Array(),
    }] };
  /** Finished steps in the numbers of the plan that is given out. */
  const doneOf = (done: ReadonlySet<number>): ReadonlySet<number> =>
    isJoined && done.size > 0 ? new Set(begun.steps.keys()) : done;
  timed = settleKept(
    timed,
    movement,
    isResumed ? timed.schedule.seconds[timed.begin]! : -Infinity,
  );
  const sunk: ReadonlyMap<string, number> = sinkContacts(
    timed,
    movement.pieces,
    leg?.finished?.sunk ?? new Map(),
  );
  if (sunk.size > 0) {
    timed = holdSunk(timed, sunk);
    begun = holdSunk(begun, sunk);
    movement = valueOrBefore(
      timed.passes,
      [],
      playMovement(timed, movement),
      movement,
    );
  }
  if (needsSolids(timed.staging))
    prepareSolids(timed).findings.forEach((finding) =>
      timed.passes.tell(finding),
    );
  if (timed.requests.length > 0)
    replay = replayLoads(declared.passes.solvePose);
  const demandedBodies: ReadonlySet<number> | null = timed.demand === undefined
    ? null
    : new Set(
        timed.demand.unknowns.flatMap(({ unknown }) =>
          unknown.root || unknown.coordinates.length > 0 ? [unknown.body] : [],
        ),
      );
  const demandedSteps: ReadonlySet<number> | null = (() => {
    if (demandedBodies === null) return null;
    const needed = new Set<number>();
    for (let step = timed.steps.length - 1; step >= 0; --step) {
      const { stretches, runs, after } = timed.steps[step]!;
      let active = needed.has(step);
      if (!active) {
        for (let i = 0; i < stretches.length; ++i) {
          if (demandedBodies.has(stretches[i]!.body)) {
            active = true;
            break;
          }
        }
      }
      if (!active) {
        for (let i = 0; i < runs.length && !active; ++i) {
          for (const body of bodiesOfRequest(timed.requests[runs[i]!.request]!)) {
            if (demandedBodies.has(body)) {
              active = true;
              break;
            }
          }
        }
      }
      if (!active) continue;
      needed.add(step);
      for (let i = 0; i < after.length; ++i) needed.add(after[i]!);
    }
    return needed;
  })();
  const first: IPassed | IRetimed = playFrom("first", {
    step: 0,
    timed,
    begun,
    movement: {
      ...movement,
      outside: { ...movement.outside, loads: loadRuns(timed, movement, movement.runs).loads },
    },
    look: null,
    done: timed.steps.flatMap(({ stretches, runs }, step) =>
      (demandedSteps !== null && !demandedSteps.has(step)) ||
      (leg !== null && ![...stretches.map(({ body }) => body), ...runs.flatMap((
        { request },
      ) => Array.from(bodiesOfRequest(timed.requests[request]!)))].some((
        body,
      ) => leg.bodies.has(body)))
        ? [step]
        : [],
    ),
    known: [],
    told: [],
    knots: [],
    held: [],
    rounds: [],
    assumed: [],
  }, before);
  if (first.type === "again") return first;
  if (first.loaded === null) return settle(first);
  // The steps before the first one that did not know its loads would come out as they are.
  const mark: IProgress = first.before(first.loaded.step);
  const { loads } = first.played.movement.outside;
  replay?.restart(timed, first.played.movement, first.loaded.bodies);
  const second: IPassed | IRetimed = playFrom(
    "second",
    {
      ...mark,
      movement: {
        ...mark.movement,
        outside: { ...mark.movement.outside, loads },
      },
    },
    first.played.looked,
  );
  if (second.type === "again") return second;
  const score: IMovementScore = scoreMovement(timed.staging, second.played.checked);
  return settle(
    compareScores(scoreMovement(timed.staging, first.played.checked, undefined, score), score) < 0 ? first : second,
  );

  /** Take a movement, or play once more when something came to a loose thing in it that ran without it. */
  function settle(passed: IPassed): IPlayedSteps | IRetimed {
    const reached: ReturnType<typeof findReached> = findReached({
      timed: unordered,
      requests: timed.requests,
      laid: laidPieces,
      finished: passed.played.movement,
      state,
    });
    if (reached === null) return passed.close();
    const { looked } = passed.played;
    if (reached.isOrdered && solve !== null)
      return {
        type: "again",
        timed: declared,
        state: reached.state,
        ...(looked !== null && { looked }),
        looks,
      };
    const { bodies } = timed.staging;
    for (const { body, beside } of reached.missed) {
      const near: string = beside.map((one) => bodies[one]!.id).join(", ");
      declared.passes.tell(stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments: ["bodies", body],
        value: near,
        expected: "Loose things that run with everything that comes near them",
        reason: `In the solved movement ${near} and something loose of ${bodies[body]!.id} can be at one place. It was run without them, and no other round lets it wait for them. Whether they touch is not known.`,
        fix: "Keep these bodies apart, or state a meeting or a relation between them.",
      }));
    }
    return passed.close();
  }

  /** Play all steps from one of them on. What an earlier play has seen helps the first of them. */
  function playFrom(
    pass: "first" | "second",
    from: IProgress,
    seen: ILooked | null,
  ): IPassed | IRetimed {
    let { timed, begun, movement, look } = from;
    let looked: ILooked | null = seen;
    /** Give a play up for other times, with what it has seen. */
    const again = ({ look: last, ...next }: IRetimed): IRetimed => {
      const seenLast: ILooked | null = last === undefined
        ? looked
        : { timed, look: last };
      return seenLast === null ? next : { ...next, looked: seenLast, looks };
    };
    // What was found is told only of the movement that stays.
    const told: Parameters<IPasses["tell"]>[] = [...from.told];
    timed =
      { ...timed, passes: { ...timed.passes, tell: (...one) => told.push(one) } };
    let plan: ReturnType<typeof prepareStepInputs.forPlay> | undefined;
    const knots: ISolvedKnot[] = [...from.knots];
    const held: IAutoMovieStagingHeld[] = [...from.held];
    const rounds: IAutoMovieStagingReportRound[] = [...from.rounds];
    const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [
      ...from.assumed,
    ];
    const done: Set<number> = new Set(from.done);
    /**
     * What stood before each step that moved bodies, where something loose may push them. The lists only grow
     * behind a mark, so it keeps how long they were. No third play begins at one, so the second marks nothing.
     */
    const marks: Map<number, IMark> = new Map();
    const isMarked: boolean = pass === "first" && timed.requests.length > 0;
    /** The second from which on no work is needed. */
    function endOf(): number {
      return asked?.ends({
        timed: begun.tracks === timed.tracks ? begun : { ...begun, tracks: timed.tracks },
        movement,
        loose: legsOfRuns(timed, movement.runs, leg),
        done: doneOf(done),
      }) ?? Infinity;
    }
    let end: number = endOf();
    let neededCacheEnd: number | undefined;
    let neededCacheSteps: ITimed["steps"] | null = null;
    let neededCacheSchedule: ITimed["schedule"] | null = null;
    let neededCache: ReadonlySet<number> = new Set();
    const readNeeded = (): ReadonlySet<number> => {
      if (
        neededCacheSteps !== timed.steps ||
        neededCacheSchedule !== timed.schedule ||
        neededCacheEnd !== end
      ) {
        neededCacheSteps = timed.steps;
        neededCacheSchedule = timed.schedule;
        neededCacheEnd = end;
        neededCache = neededSteps(timed, end);
      }
      return neededCache;
    };
    /** What pushed the bodies when each step settled them. */
    const known: (IMovement["outside"] | undefined)[] = [...from.known];
    /** Run what waits for a step. */
    const finish = (step: number): void => {
      known[step] = movement.outside;
      movement = playRuns(timed, movement, step, leg);
      done.add(step);
      end = endOf();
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
    const avoid = (step: number, lifted: IMovement): ILedAround =>
      madeOr<ILedAround>(
        step,
        leadAround(
          timed,
          lifted,
          step,
          [],
          looked?.look.staging === timed.staging
            ? looked.look.distances
            : null,
        ),
        { movement: lifted, distances: null },
      );
    for (let { step } = from; step < timed.steps.length; ++step) {
      if (done.has(step) || !readNeeded().has(step)) continue;
      if (timed.steps[step]!.stretches.length === 0) {
        finish(step);
        continue;
      }
      if (isMarked)
        marks.set(step, {
          timed, begun, movement, look, done: done.size,
          told: told.length, knots: knots.length, held: held.length, rounds: rounds.length, assumed: assumed.length,
        });
      replay?.enter(step);
      enter(`${pass}/${actorStep < 0 ? step : actorStep}`);
      const kept = pass === "second" && replay?.independent(step)
        ? independent.get(step)
        : undefined;
      if (kept !== undefined && timed.staging === kept.before.timed.staging &&
          timed.schedule === kept.before.timed.schedule && timed.tracks === kept.before.timed.tracks &&
          timed.touches === kept.before.timed.touches && timed.struck === kept.before.timed.struck) {
        const quiet = holdFindings(timed);
        const restored = restoreStep(
          quiet.timed,
          step,
          movement,
          kept.before.movement,
          kept.after,
        );
        if (restored !== null) {
          quiet.release();
          movement = restored;
          for (const knot of kept.played) knots.push(knot);
          for (const one of kept.assumed) assumed.push(one);
          look = null;
          finish(step);
          continue;
        }
      }
      let way: ILedStep | IRetimed;
      if (baseOnly || bases?.owners.has(step)) {
        // Only a nonfixed rest can open a root for mass. All roots in a
        // distance plan are prescribed or fixed and no target can hear a mass.
        const near = bases?.distances ? avoid(step, movement) : null;
        const around = near?.movement ?? movement;
        way = {
          type: "led",
          led: { timed, movement, targets: [], plans: [], assumed: [] },
          settled: { next: null, rounds: [] },
          lifted: movement,
          around,
          distances: near?.distances ?? null,
          moved: around.corrections !== movement.corrections
            ? moveRound(timed, movement, around, step, [], "/0")
            : {
              ...holdFindings(timed),
              movement,
              held: [],
              outside: movement.outside,
              isMoved: false,
            },
        };
      } else {
        plan ??= prepareStepInputs.forPlay(timed);
        const input = plan.inputs[step]!;
        const changed = madeOr(step, beginChanged(timed, movement, step, leg, input), {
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
          if (meeting.next !== null) return again(meeting.next);
          rounds.push(...meeting.rounds);
        }
        movement = madeOr(step, firstWay(timed, movement, step, input), movement);
        let rested: ITimed = madeOr(
          step,
          placeRests(timed, movement, step, input, plan.neighbours),
          timed,
        );
        // A held thing hangs on the numbers that were chosen just now.
        if (rested !== timed) {
          // Share the new root givers with playback. The step order, frames
          // and clock still own exactly the same lists of declarations.
          rested = prepareRoots(rested, timed.roots?.staging === timed.staging ? input.relations : undefined);
          movement = madeOr(step, playMovement(rested, movement), movement);
          plan.renew(rested, step);
        }
        timed = rested;

        const stood: ITimed = timed;
        const toldBefore: number = told.length;
        /** Flights that were timed before, those of all legs or else those of the leads of this step. */
        const flown: IKeptFlight[] = stood.passes.flights?.timed ?? [];
        /** Lead the step through its targets and move its masses over that way. */
        const lead = (
          part: string,
          heard?: Parameters<typeof leadTargets>[4],
        ): ILedStep | IRetimed => {
          told.length = toldBefore;
          const led: ReturnType<typeof leadTargets> = leadTargets(
            stood,
            movement,
            step,
            knots,
            heard,
            targetTimes ??= prepareTargetTimes(stood),
          );
          const { targets, plans } = led;
          ({ timed } = led);
          tellUnplaced(timed, step, targets, input);
          const bounds: readonly IAskedDuration[] = madeOr(
            step,
            boundApproaches(timed, led.movement, targets, plans),
            [],
          );
          // Time flights immediately once target poses exist, before liftOverEdges/leadAround, so retiming never wastes edge passes.
          const flights: ReturnType<typeof timeFlights> = solve === null
            ? { success: true, value: [] }
            : timeFlights(timed, led.movement.pieces, step, flown);
          findingsOf(flights).forEach((finding) => timed.passes.tell(finding));
          const settled: IRetiming = madeOr(
            step,
            settleSeconds(
              timed,
              state,
              step,
              led.movement.pieces,
              [...bounds, ...flights.value],
              solve,
              input,
            ),
            { next: null, rounds: [] },
          );
          if (settled.next !== null) return again(settled.next);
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
          const { movement: around, distances }: ILedAround = avoid(step, lifted);
          return {
            type: "led",
            led,
            settled,
            lifted,
            around,
            distances,
            moved: moveRound(timed, lifted, around, step, targets, part),
          };
        };
        way = lead("/0");
        if (way.type === "again") return way;
        // Its masses are moved now, so a pose whose root they miss is asked once more under them.
        const heard: Parameters<typeof leadTargets>[4] = madeOr(
          step,
          hearMasses(timed, way.moved.movement, way.moved.held, way.led.targets),
          new Map(),
        );
        if (heard.size > 0) way = lead("/heard", heard);
        if (way.type === "again") return way;
      }
      const { led, settled, lifted, around, distances: near, moved } = way;
      const { targets } = led;
      // Without its corrections a step plays the ways through its targets.
      const corrected: IStepEnd | IRetimed = madeOr<IStepEnd | IRetimed>(
        step,
        settleStep(
          timed,
          lifted,
          around,
          step,
          targets,
          (violations, when) =>
            stretchTimes(actorStep < 0 ? timed : begun, state, actorStep < 0 ? step : actorStep, violations, solve, when),
          looked,
          near,
          moved,
        ),
        {
          type: "settled",
          movement: around,
          look: null,
          works: [],
          held: [],
          rounds: [],
        },
      );
      if (corrected.type === "again") return again(corrected);
      ({ movement, look } = corrected);
      if (look !== null) looked = { timed, look };
      const solved: readonly ISolvedKnot[] = corrected.works.flatMap(
        (work) => work.knots,
      );
      // A pose that was solved again says itself what stood against a statement.
      const played: readonly ISolvedKnot[] = [
        ...targets.map(({ knot }) => knot).filter((knot) => !solved.some((
          one,
        ) => one.second === knot.second)),
        ...solved,
      ];
      for (const knot of played) knots.push(knot);
      for (const one of corrected.held) held.push(one);
      for (const round of settled.rounds) rounds.push(round);
      for (const round of corrected.rounds) rounds.push(round);
      assumed.push(...led.assumed, ...nameSwings(timed, corrected.works));
      const prior = marks.get(step);
      if (prior !== undefined && prior.timed === timed && prior.begun === begun &&
          prior.told === told.length && prior.held === held.length && prior.rounds === rounds.length &&
          corrected.works.length === 0 && corrected.look !== null && timed.open.length === 0 &&
          (solve === null ||
            (timed.staging.durations.length === 0 &&
            timed.curved.length === 0)) &&
          played.every(({ parts }) => parts.every(({ stopped, answers }) =>
            stopped === "settled" && answers.every(({ outcome }) => outcome.type === "met"))))
        independent.set(step, { before: prior, after: movement, played, assumed: led.assumed });
      finish(step);
    }
    // No step has measured what pushes the bodies that none has moved.
    if (!baseOnly) {
      const unmeasured: readonly number[] = [...timed.staging.bodies.keys()].filter(
        (body) =>
          (demandedBodies === null || demandedBodies.has(body)) &&
          !movement.outside.bodies.includes(body),
      );
      movement =
        { ...movement, outside: measureOutside(holdFindings(timed).timed, movement, unmeasured, movement.outside) };
    } else movement = { ...movement };
    // Each step looks only at its own pairs and at the frames that its own additions move.
    const isWhole = ({ pieces, outside, wanted: known, distances }: ILook): boolean =>
      pieces === movement.pieces && outside === movement.outside &&
      (!isJoined || joinFixed || !distances.findings?.length) &&
      (demandedSteps === null ? timed.steps.length : demandedSteps.size) <= 1 &&
      movement.moved.every(({ wanted }) =>
        wanted.every((one) => known.includes(one)),
      );
    // The next leg moves on otherwise and tests what is behind its begin, so nothing counts beyond it here.
    const isWithin = ({ checked }: ILook): boolean => checked.violations.every(
      ({ interval }) => interval.end <= end,
    );
    const judge = (
      last: ILook | null,
    ): Pick<ILook, "checked" | "distances"> => {
      enter(`${pass}/end`);
      const only: ReturnType<typeof checkMovement> = checkMovement(
        timed,
        movement,
        null,
        last,
        movement.moved,
        end,
      );
      if (only.success) return only.value;
      only.errors.forEach(tellAt(timed.passes, []));
      return {
        checked: untestedCheck(timed),
        distances: measureClearance(timed, movement, null, null).value!,
      };
    };
    const { checked, distances }: ReturnType<typeof judge> =
      look !== null && isWhole(look) && isWithin(look) ? look : judge(look);
    const loaded: ReturnType<typeof findLoaded> = findLoaded(
      timed,
      known,
      movement,
      checked,
    );
    movement.added.findings.forEach((finding) => timed.passes.tell(finding));
    movement.slips.forEach((finding) => timed.passes.tell(finding));
    const played: IPlayedSteps = {
      type: "played",
      timed: { ...begun, passes: declared.passes },
      movement: {
        ...movement,
        rests: listRests(begun.staging, timed.staging),
        sunk,
      },
      tracks: timed.tracks,
      checked,
      held: [...held, ...collectHeld(knots)].sort(
        (a, b) => a.second - b.second || a.statement - b.statement,
      ),
      rounds,
      assumed,
      done: doneOf(done),
      loose: legsOfRuns(timed, movement.runs, leg),
      distances,
      looked,
      looks,
      clearances,
    };
    return {
      type: "passed",
      played,
      loaded,
      before: (step) => {
        const { timed: at, begun: bare, movement: moved, look: last, ...counts } = marks.get(step)!;
        return {
          step, timed: at, begun: bare, movement: moved, look: last,
          done: [...done].slice(0, counts.done),
          // Each step writes its own place, in order.
          known: known.slice(0, step),
          told: told.slice(0, counts.told),
          knots: knots.slice(0, counts.knots),
          held: held.slice(0, counts.held),
          rounds: rounds.slice(0, counts.rounds),
          assumed: assumed.slice(0, counts.assumed),
        };
      },
      close: () => {
        told.forEach((one) => declared.passes.tell(...one));
        tellUnprovedContacts(declared, checked.answers.requirements, end);
        return loaded === null
          ? played
          : {
              ...played,
              rounds: [
                ...rounds,
                {
                  work: "load", bodies: loaded.bodies.map((body) => timed.staging.bodies[body]!.id), interval: loaded.interval,
                  rounds: 1, remains: { value: loaded.off, unit: "m" },
                },
              ],
            };
      },
    };
  }
}

/**
 * Original steps with complete keyed roots. Only a complete plan can combine steps.
 * @reference [MovieSceneCompiledDataManager](https://github.com/EpicGames/UnrealEngine/blob/5.8/Engine/Source/Runtime/MovieScene/Private/Compilation/MovieSceneCompiledDataManager.cpp)
 *   Keep ordered evaluation groups separate where work must finish before the next group.
 */
function baseSteps(timed: ITimed, fixed: boolean): { complete: boolean; owners: Set<number>; distances: boolean } | null {
  const { staging: { bodies, statements }, steps, schedule: { seconds } } = timed;
  for (const body of bodies) {
    if (body.from !== 0 || body.to !== 1 || body.pickup !== undefined || body.simulates?.length ||
        body.fittings?.length || body.layers?.length || body.settles || body.start?.in.type !== "fixed") return null;
    const origin = body.start.in.body;
    if (origin !== -1 && (body.fixed || !bodies[origin]?.fixed)) return null;
    if (!fixed && body.fixed && (body.rig.coordinates.length || body.rig.rig.relations?.length)) return null;
  }
  const roots = new Map<number, "keyed" | "covered" | "partial">();
  for (const { statement, bodies: members, from, to, moments } of statements) {
    if (statement.type !== "base") continue;
    const { root } = statement;
    if (root?.in && root.in.type !== "world") return null;
    if (fixed) continue;
    const body = members[0]!;
    if (bodies[body]!.fixed) return null;
    // A phase midpoint alone cannot prove coverage of offset keys.
    const first = 2 + statement.keys.length;
    roots.set(body, !roots.has(body) && root !== undefined &&
      seconds[from] === seconds[0] && seconds[to] === seconds[1] &&
      seconds[moments[first]!] === seconds[0] &&
      seconds[moments[first + root.keys.length - 1]!] === seconds[1] ? "keyed" : "partial");
  }
  const owners = new Set<number>();
  if (fixed) return { complete: true, owners, distances: false };
  // A rig's own distance rules need the original step order for avoidance
  // and timing checks, even when keys cover the entire movement.
  if (steps.length !== bodies.length) return null;
  const distances = needsSolids(timed.staging, "measure");
  if (distances && (timed.passes.debit || timed.passes.reserve ||
      timed.rolling.layers.length || timed.rolling.led.length ||
      statements.some(({ sets }) => sets.length > 0))) return null;
  for (const { body, holder, depth, interval, by } of rootSections(timed, true)) {
    if (holder !== -1 || depth !== 0) return null;
    if (bodies[body]!.fixed) {
      if (by !== "rest" || interval.start !== seconds[0] || interval.end !== seconds[1]) return null;
    } else roots.set(body, roots.get(body) === "keyed" && by === "base" &&
      interval.start === seconds[0] && interval.end === seconds[1] ? "covered" : "partial");
  }
  let complete = true;
  for (const [step, { stretches }] of steps.entries()) {
    if (stretches.length !== 1) return null;
    const { body } = stretches[0]!;
    if (bodies[body]!.fixed) continue;
    if (roots.get(body) === "covered") owners.add(step);
    else complete = false;
  }
  return owners.size && (complete || !distances) ? { complete, owners, distances } : null;
}

/** From where steps are played, with what those before have made. */
interface IProgress {
  /** Number of the next step. */
  readonly step: number;
  readonly timed: ITimed;

  /** The staging at its seconds, before any contact has got its place. */
  readonly begun: ITimed;

  /** The movement before that step, with what is known to push its bodies. */
  readonly movement: IMovement;

  /** The last look of a step at the movement, or `null` when none has looked. */
  readonly look: ILook | null;

  /** Numbers of the steps that need no more work. */
  readonly done: readonly number[];

  /** What pushed the bodies when each step settled them. */
  readonly known: readonly (IMovement["outside"] | undefined)[];

  /** What was found of the movement. */
  readonly told: readonly Parameters<IPasses["tell"]>[];
  readonly knots: readonly ISolvedKnot[];
  readonly held: readonly IAutoMovieStagingHeld[];
  readonly rounds: readonly IAutoMovieStagingReportRound[];
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}

/** What stood before a step, with how long each list was. */
interface IMark
  extends
    Pick<IProgress, "timed" | "begun" | "movement" | "look">,
    Readonly<Record<"done" | "told" | "knots" | "held" | "rounds" | "assumed", number>> {}

/** One step as it is led through its targets, with its masses moved over that way. */
interface ILedStep {
  readonly type: "led";
  readonly led: ReturnType<typeof leadTargets>;

  /** What the time of the ways has asked for. */
  readonly settled: IRetiming;

  /** The movement through the targets, lifted over the edges of its contacts. */
  readonly lifted: IMovement;

  /** The same one, led around what comes too near. */
  readonly around: IMovement;
  readonly distances: ILedAround["distances"];
  readonly moved: ReturnType<typeof moveRound>;
}

/** All steps as they were played once. */
interface IPassed {
  readonly type: "passed";
  readonly played: IPlayedSteps;

  /** Bodies that loose things push otherwise than their steps have counted. */
  readonly loaded: ReturnType<typeof findLoaded>;

  /** Give what stood before a step that has moved bodies. */
  readonly before: (step: number) => IProgress;

  /** Take this movement: tell what was found on the way to it, and what its bodies did not count. */
  readonly close: () => IPlayedSteps;
}

/** The end of a step, also of one whose corrections found nothing. */
interface IStepEnd extends Pick<ICorrected, "movement" | "works" | "rounds"> {
  readonly type: "settled";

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

  /** The last look of a step, or that of the play before when no step has looked. `null` when there is none. */
  readonly looked: ILooked | null;

  /** All looks at it, for a play that differs from this one in little. */
  readonly looks: ILooks;

  /** All clearance looks by play place, for cross-edition reuse of unchanged intervals. */
  readonly clearances: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>;
}
