import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { bindClearances } from "../clearance-measuring/bindClearances";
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
import { tellAt } from "../finding-placing/tellAt";
import { timeFlights } from "../flight-timing/timeFlights";
import { groundTracks } from "../frame-moving/groundTracks";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { ILooseLeg } from "../loose-running/ILooseLeg";
import { bodiesOfRequest } from "../loose-running/bodiesOfRequest";
import { findLoaded } from "../loose-running/findLoaded";
import { legsOfRuns } from "../loose-running/legsOfRuns";
import { loadRuns } from "../loose-running/loadRuns";
import { playRuns } from "../loose-running/playRuns";
import { measureOutside } from "../outside-influence/measureOutside";
import { standBase } from "../piece-joining/standBase";
import { layBase } from "../root-carrying/layBase";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { boundApproaches } from "../schedule-setting/boundApproaches";
import { stretchTimes } from "../schedule-setting/stretchTimes";
import { bindOrder } from "../solve-order/bindOrder";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSwings } from "../span-correcting/nameSwings";
import { bindPoses } from "../target-solving/bindPoses";
import { leadTargets } from "../target-solving/leadTargets";
import type { ICorrected } from "./ICorrected";
import type { ILegAsked } from "./ILegAsked";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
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
import { firstWay } from "./firstWay";
import { holdFindings } from "./holdFindings";
import { neededSteps } from "./neededSteps";
import { orderRequests } from "./orderRequests";
import { playMovement } from "./playMovement";
import { resumeMovement } from "./resumeMovement";
import { scoreMovement } from "./scoreMovement";
import { settleKept } from "./settleKept";
import { settleSeconds } from "./settleSeconds";
import { settleStep } from "./settleStep";
import { startBodies } from "./startBodies";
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
 * joints that follow both.
 *
 * Before a step sets off, the bodies that a change begins in it get their state from those that end.
 * Then the second of each contact to which it goes is found from the finished movement of its target.
 *
 * When it is played from the begin of a leg on, everything finished stands in front, and each body
 * that begins there goes on from the place and the speed that it has. A step whose bodies all
 * go on needs no work, and neither does one that begins where the leg ends.
 *
 * Behind the bodies of a step run the loose things that wait for them. Where these push a body by more
 * than its balance may miss and its step did not know of it, all steps are played once more with these
 * loads. The better one of both movements stays, and what its bodies did not count is told.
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
  // All steps speak of one staging at one set of seconds, so what hangs on these alone is prepared once.
  let timed: ITimed = {
    ...declared,
    passes: {
      ...declared.passes, ...bindClearances(declared.passes), ...bindPoses(declared.passes), orderSolve: bindOrder(),
    },
  };
  timed = { ...timed, tracks: groundTracks(timed) };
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
  // The ways so far tell what pushes the bodies until their own step measures it again, and tells it then.
  const begin: IBegin = {
    timed,
    begun,
    movement: {
      ...movement,
      outside: measureOutside(holdFindings(timed).timed, movement, [...timed.staging.bodies.keys()], { ...movement.outside, loads: loadRuns(timed, movement, movement.runs).loads }),
    },
  };
  // Only a whole staging can reuse independent steps if loose things change the loads.
  const record: boolean = asked === null &&
    timed.steps.length > 1 &&
    timed.requests.length > 0 &&
    timed.staging.staging.clearance === null &&
    begin.movement.runs.length === 0;
  const first: IPassed | IRetimed = playAll(begin, record);
  if (first.type === "again") return first;
  if (first.loaded === null) return first.close();
  const { loads } = first.played.movement.outside;
  const fallbackMovement: IMovement = {
    ...begin.movement,
    outside: { ...begin.movement.outside, loads },
  };
  const mayReuseUncoupled: boolean = record &&
    (first.played.movement.gaps?.length ?? 0) === 0 &&
    !timed.staging.statements.some(({ statement, sets }: IAutoMovieResolvedStatement): boolean =>
      statement.type === "influence" ||
      (statement.type === "addition" && statement.follows !== undefined) ||
      sets.some((one: IAutoMovieResolvedSet): boolean => one.carried === true),
    );
  let coupledBodies: Set<number> | null = null;
  let coupledSteps: Set<number> | null = null;
  let statementGroups: readonly (readonly number[])[] | null = null;
  if (mayReuseUncoupled) {
    // Build full transitive body-coupling closure across steps, loose requests, and all statements
    // (bodies, sets, frames/holders/targets) so uncoupled steps are strictly independent.
    coupledBodies = new Set(first.loaded.bodies);
    for (const load of loads)
      for (const force of load.forces) coupledBodies.add(force.body);
    const stepBodies = (step: number): readonly number[] => [
      ...timed.steps[step]!.stretches.map(({ body }) => body),
      ...timed.steps[step]!.runs.flatMap(({ request }) =>
        Array.from(bodiesOfRequest(timed.requests[request]!)),
      ),
    ];
    const statementSets: Set<number>[] = timed.staging.statements.map((one) => {
      const set: Set<number> = new Set(one.bodies);
      for (const s of one.sets)
        for (const part of s.parts) set.add(part.body);
      for (const frame of one.frames)
        for (const b of bodiesOfFrame(frame)) set.add(b);
      for (const coord of one.coordinates) set.add(coord.body);
      return set;
    });
    let stGrew: boolean = true;
    while (stGrew) {
      stGrew = false;
      for (let i: number = 0; i < timed.staging.statements.length; ++i) {
        const target: Set<number> = statementSets[i]!;
        for (const ref of timed.staging.statements[i]!.statements) {
          const refSet: Set<number> | undefined = statementSets[ref];
          if (refSet === undefined) continue;
          for (const body of refSet) {
            if (!target.has(body)) {
              target.add(body);
              stGrew = true;
            }
          }
        }
      }
    }
    statementGroups = statementSets.map((set) => [...set]);
    const startGroups: readonly (readonly number[])[] = timed.staging.bodies.flatMap(
      (one, body) => (one.start === null ? [] : [[body, ...bodiesOfFrame(one.start.in)]]),
    );
    const couplingGroups: readonly (readonly number[])[] = [
      ...statementGroups,
      ...startGroups,
    ];
    coupledSteps = new Set();
    let grew: boolean = true;
    while (grew) {
      grew = false;
      for (const group of couplingGroups) {
        if (group.length > 1 && group.some((b) => coupledBodies!.has(b))) {
          for (const b of group) {
            if (!coupledBodies!.has(b)) {
              coupledBodies!.add(b);
              grew = true;
            }
          }
        }
      }
      for (let step: number = 0; step < timed.steps.length; ++step) {
        if (coupledSteps.has(step)) continue;
        const own: readonly number[] = stepBodies(step);
        if (own.some((body) => coupledBodies!.has(body))) {
          coupledSteps.add(step);
          for (const body of own) {
            if (!coupledBodies!.has(body)) {
              coupledBodies!.add(body);
              grew = true;
            }
          }
        }
      }
    }
  }
  const canReuseUncoupled: boolean =
    coupledBodies !== null &&
    coupledSteps !== null &&
    statementGroups !== null &&
    coupledSteps.size < timed.steps.length &&
    first.steps.every(
      (rec, step) => coupledSteps!.has(step) || !rec.mutatedTimed,
    );
  const secondSeedTold: Parameters<IPasses["tell"]>[] = [];
  const secondTimed: ITimed = {
    ...timed,
    passes: { ...timed.passes, tell: (...one) => secondSeedTold.push(one) },
  };
  const seed = canReuseUncoupled
    ? playMovement(secondTimed, {
        ...begin.movement,
        stated: [
          ...begin.movement.stated.filter((piece) => coupledBodies!.has(piece.body)),
          ...first.played.movement.stated.filter((piece) => !coupledBodies!.has(piece.body)),
        ],
        led: [
          ...begin.movement.led.filter(({ body }) => coupledBodies!.has(body)),
          ...first.played.movement.led.filter(({ body }) => !coupledBodies!.has(body)),
        ],
        taken: [
          ...begin.movement.taken.filter(({ body }) => coupledBodies!.has(body)),
          ...first.played.movement.taken.filter(({ body }) => !coupledBodies!.has(body)),
        ],
        corrections: [
          ...begin.movement.corrections.filter(({ body }) => coupledBodies!.has(body)),
          ...first.played.movement.corrections.filter(({ body }) => !coupledBodies!.has(body)),
        ],
        raised: [
          ...begin.movement.raised.filter(({ body }) => coupledBodies!.has(body)),
          ...first.played.movement.raised.filter(({ body }) => !coupledBodies!.has(body)),
        ],
        moved: first.played.movement.moved.filter((one) =>
          one.targets.every(({ statement }) =>
            statementGroups![statement]!.every((body) => !coupledBodies!.has(body)),
          ),
        ),
        masses: first.played.movement.masses.filter(({ bodies }) =>
          bodies.every((body) => !coupledBodies!.has(body)),
        ),
        runs: first.played.movement.runs.filter(({ run }) =>
          run.pieces.every(({ body }) => !coupledBodies!.has(body)) &&
          run.loose.every(({ body }) => !coupledBodies!.has(body)) &&
          run.end.every(({ part }) => !coupledBodies!.has(part.body)),
        ),
        outside: { ...begin.movement.outside, loads },
      })
    : null;
  const second: IPassed | IRetimed = seed !== null && seed.success
    ? playAll(
        { ...begin, movement: seed.value },
        false,
        coupledSteps!,
        first.steps,
        secondSeedTold,
      )
    : playAll({ ...begin, movement: fallbackMovement }, false);
  if (second.type === "again") return second;
  const [one, other] = [first, second].map(({ played }) =>
    scoreMovement(timed.staging, played.checked),
  );
  return (compareScores(one!, other!) < 0 ? first : second).close();

  /** Play all steps from their begin, optionally skipping steps outside `onlySteps` while carrying their state. */
  function playAll(
    from: IBegin,
    save: boolean,
    onlySteps: ReadonlySet<number> | null = null,
    carried: readonly IStepRecord[] | null = null,
    initialTold: readonly Parameters<IPasses["tell"]>[] = [],
  ): IPassed | IRetimed {
    let { timed, begun, movement } = from;
    let look: ILook | null = null;
    // What was found is told only of the movement that stays.
    const told: Parameters<IPasses["tell"]>[] = [...initialTold];
    timed =
      { ...timed, passes: { ...timed.passes, tell: (...one) => told.push(one) } };
    const knots: ISolvedKnot[] = [];
    const held: IAutoMovieStagingHeld[] = [];
    const rounds: IAutoMovieStagingReportRound[] = [];
    const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
    const stepRecords: IStepRecord[] = save ? timed.steps.map((): IStepRecord => ({
      mutatedTimed: false,
      told: [],
      knots: [],
      held: [],
      rounds: [],
      assumed: [],
      known: undefined,
    })) : [];
    const done: Set<number> = new Set(
      timed.steps.flatMap(({ stretches, runs }, step) =>
        (onlySteps !== null && !onlySteps.has(step)) ||
        (leg !== null && ![...stretches.map(({ body }) => body), ...runs.flatMap((
          { request },
        ) => Array.from(bodiesOfRequest(timed.requests[request]!)))].some((
          body,
        ) => leg.bodies.has(body)))
          ? [step]
          : [],
      ),
    );
    /** The second from which on no work is needed. */
    function endOf(): number {
      return asked?.ends({
        timed: begun.tracks === timed.tracks ? begun : { ...begun, tracks: timed.tracks },
        movement,
        loose: legsOfRuns(timed, movement.runs, leg),
        done,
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
    const known: (IMovement["outside"] | undefined)[] = [];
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
    for (let step: number = 0; step < timed.steps.length; ++step) {
      if (onlySteps !== null && !onlySteps.has(step)) {
        if (carried !== null) {
          const rec: IStepRecord = carried[step]!;
          told.push(...rec.told);
          knots.push(...rec.knots);
          held.push(...rec.held);
          rounds.push(...rec.rounds);
          assumed.push(...rec.assumed);
          known[step] = rec.known;
        }
        continue;
      }
      if (done.has(step) || !readNeeded().has(step)) continue;
      const beforeTimed: ITimed = timed;
      const beforeBegun: ITimed = begun;
      const toldStart: number = told.length;
      const knotsStart: number = knots.length;
      const heldStart: number = held.length;
      const roundsStart: number = rounds.length;
      const assumedStart: number = assumed.length;
      if (timed.steps[step]!.stretches.length === 0) {
        finish(step);
        if (save) stepRecords[step] = {
          mutatedTimed: false,
          told: told.slice(toldStart),
          knots: knots.slice(knotsStart),
          held: held.slice(heldStart),
          rounds: rounds.slice(roundsStart),
          assumed: assumed.slice(assumedStart),
          known: known[step],
        };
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
      const { targets, plans } = led;
      ({ timed } = led);
      tellUnplaced(timed, step, targets);
      const bounds: readonly IAskedDuration[] = madeOr(
        step,
        boundApproaches(timed, led.movement, targets, plans),
        [],
      );
      // Time flights immediately once target poses exist, before liftOverEdges/leadAround, so retiming never wastes edge passes.
      const flights: ReturnType<typeof timeFlights> = solve === null
        ? { success: true, value: [] }
        : timeFlights(timed, led.movement.pieces, step);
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
        ),
        { next: null, rounds: [] },
      );
      if (settled.next !== null) return settled.next;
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
      const { movement: around, distances: near }: ILedAround = madeOr<ILedAround>(
        step,
        leadAround(timed, lifted, step, [], null),
        { movement: lifted, distances: null },
      );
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
          look === null ? null : { timed: beforeTimed, look },
          near,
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
      if (corrected.type === "again") return corrected;
      ({ movement, look } = corrected);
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
      );
      finish(step);
      if (save) stepRecords[step] = {
        mutatedTimed: timed !== beforeTimed || begun !== beforeBegun,
        told: told.slice(toldStart),
        knots: knots.slice(knotsStart),
        held: held.slice(heldStart),
        rounds: rounds.slice(roundsStart),
        assumed: assumed.slice(assumedStart),
        known: known[step],
      };
    }
    // Each step looks only at its own pairs and at the frames that its own additions move.
    const isWhole = ({ pieces, wanted: known }: ILook): boolean =>
      pieces === movement.pieces &&
      timed.steps.length <= 1 &&
      movement.moved.every(({ wanted }) =>
        wanted.every((one) => known.includes(one)),
      );
    // The next leg moves on otherwise and tests what is behind its begin, so nothing counts beyond it here.
    const isWithin = ({ checked }: ILook): boolean => checked.violations.every(
      ({ interval }) => interval.end <= end,
    );
    const judge = (last: ILook | null): Pick<ILook, "checked" | "distances"> => {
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
      movement.outside,
    );
    movement.added.findings.forEach((finding) => timed.passes.tell(finding));
    movement.slips.forEach((finding) => timed.passes.tell(finding));
    held.push(...collectHeld(knots));
    held.sort((a, b) => a.second - b.second || a.statement - b.statement);
    const played: IPlayedSteps = {
      type: "played",
      timed: { ...begun, passes: declared.passes },
      movement: { ...movement, rests: listRests(begun.staging, timed.staging), sunk },
      tracks: timed.tracks,
      checked,
      held,
      rounds,
      assumed,
      done,
      loose: legsOfRuns(timed, movement.runs, leg),
      distances,
    };
    return {
      type: "passed",
      played,
      loaded,
      steps: stepRecords,
      close: () => {
        told.forEach((one) => declared.passes.tell(...one));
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

/** From where all steps are played. */
interface IBegin {
  readonly timed: ITimed;

  /** The staging at its seconds, before any contact has got its place. */
  readonly begun: ITimed;

  /** The movement before the first step, with what is known to push its bodies. */
  readonly movement: IMovement;
}

/** All steps as they were played once. */
interface IPassed {
  readonly type: "passed";
  readonly played: IPlayedSteps;

  /** Bodies that loose things push otherwise than their steps have counted. */
  readonly loaded: ReturnType<typeof findLoaded>;

  /** Per-step records for safe reuse of uncoupled steps during a load replay. */
  readonly steps: readonly IStepRecord[];

  /** Take this movement: tell what was found on the way to it, and what its bodies did not count. */
  readonly close: () => IPlayedSteps;
}

/** Artifacts emitted while playing one step. */
interface IStepRecord {
  readonly mutatedTimed: boolean;
  readonly told: readonly Parameters<IPasses["tell"]>[];
  readonly knots: readonly ISolvedKnot[];
  readonly held: readonly IAutoMovieStagingHeld[];
  readonly rounds: readonly IAutoMovieStagingReportRound[];
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
  readonly known: IMovement["outside"] | undefined;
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
}
