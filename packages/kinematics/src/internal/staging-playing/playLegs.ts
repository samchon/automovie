import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import type { IKeptFlights } from "../flight-timing/IKeptFlights";
import { closeFlights } from "../flight-timing/closeFlights";
import { openFlights } from "../flight-timing/openFlights";
import { sameInput } from "../span-recalling/sameInput";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEditionLeg } from "./IEditionLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import type { IKeptLeg } from "./IKeptLeg";
import type { ILegPlayed } from "./ILegPlayed";
import type { IPlayedLegs } from "./IPlayedLegs";
import { carryState } from "./carryState";
import { carryTouches } from "./carryTouches";
import { coursesOfLegs } from "./coursesOfLegs";
import { decideAt } from "./decideAt";
import { engageBodies } from "./engageBodies";
import { finishedSeconds } from "./finishedSeconds";
import { firstTies } from "./firstTies";
import { joinBehind } from "./joinBehind";
import { joinFinished } from "./joinFinished";
import { keepDraft } from "./keepDraft";
import { markLocks } from "./markLocks";
import { nextDecision } from "./nextDecision";
import { numbersBetween } from "./numbersBetween";
import { openEdition } from "./openEdition";
import { openLeg } from "./openLeg";
import { openedOf } from "./openedOf";
import { orderFinished } from "./orderFinished";
import { passMoments } from "./passMoments";
import { passTies } from "./passTies";
import { placeTold } from "./placeTold";
import { planLegOperations } from "./planLegOperations";
import { preparePlaces } from "./preparePlaces";
import { preparePlannedHorizon } from "./preparePlannedHorizon";
import { readBegunTies } from "./readBegunTies";
import { sameDraftClock } from "./sameDraftClock";
import { markUnread } from "./markUnread";
import { unreadParts } from "./unreadParts";

/**
 * Play a staging from one decision to the next, and join what was played.
 *
 * An event, a choice, a call-off and the end of a cycle are known only from the movement before
 * them. So each leg is played to the end as if nothing undecided came. The first second at which
 * something is decided ends it, and the next leg begins there with the state that is reached. What
 * lies before that second stays to the last bit, and so does every body that the decision does not
 * concern.
 *
 * A tie of a rig that engages, lets go or turns back ends a leg too. So in each leg every rig has plain
 * couplings alone, and only what is kept beyond the leg names the declared ones. A closed loop of joints that
 * a load has opened binds the poses to the end of that leg, and none behind it. So do two bodies that
 * meet on the way, and only those that the touch concerns begin anew there.
 *
 * Each leg uses up an event, a choice, a call-off or a cycle, and a lock or a tie with a condition stops
 * changing when it follows itself. The rounds of touches are counted. So the legs end.
 *
 * @param props.read Reads the staging with what is decided, without what is not calculated.
 * @param props.play Plays one leg. `seen` holds the looks of each round of the same leg, as it was played before here or
 *   else in another edition. `asked.passes.flights` holds the flights of all legs and lends those of that edition.
 * @param props.edition The legs of another edition of this staging, none without one. What both have in common is
 *   taken from them, and the answer is the same as without them.
 * @param props.flights The flights of that edition. Each is compared with all that it depends on, so one is taken over
 *   in whatever leg it lies, also where the legs themselves cannot be.
 * @param props.write Writes the movement that is given out, whose runs of loose things are laid in it.
 * @param props.draft Writes one that is only read once more here, up to `end` when that is given.
 * @returns Beside a failure the reading in whose places its errors speak, or `null` without one.
 */
export function playLegs(props: {
  readonly passes: AutoMovieKinematicsStepPlaying.IPasses;
  readonly read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead, AutoMovieKinematicsStepPlaying.ILegRead | null>;
  readonly play: (
    asked: AutoMovieKinematicsStepPlaying.ILegAsked,
    seen: readonly AutoMovieKinematicsStepPlaying.IHistory[],
    plan: ReturnType<typeof planLegOperations>,
  ) => IAutoMovieStagingResult<ILegPlayed>;
  readonly edition: readonly IEditionLeg[];
  readonly flights?: IKeptFlights;
  readonly write: (
    timed: AutoMovieKinematicsStepPlaying.ITimed,
    movement: AutoMovieKinematicsStepPlaying.IMovement,
    loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[],
    end?: number,
    ties?: readonly (readonly IAutoMovieStagedBody.ITieChange[])[],
    point?: IAutoMovieStagingDemand.IPoint,
  ) => Written;
  readonly draft: (
    timed: AutoMovieKinematicsStepPlaying.ITimed,
    movement: AutoMovieKinematicsStepPlaying.IMovement,
    loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[],
    end?: number,
  ) => Written;
  readonly horizon?: number;
  readonly point?: IAutoMovieStagingDemand.IPoint | null;
  readonly pointOnly?: boolean;
}): IAutoMovieStagingResult<IPlayedLegs, IPlayedLegs.IFailed> {
  const { passes, write, horizon = Infinity, point = null, pointOnly = false } = props;
  const wantsRightAtHorizon: boolean =
    point !== null && point.side !== "left" && point.second === horizon;
  const draft = keepDraft(props.draft);
  // What a decision tells is never decided again, so no later leg takes it back.
  const settled: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  let next: AutoMovieKinematicsStepPlaying.ILeg = {
    second: -Infinity,
    by: null,
    decided: [],
    passed: new Map(),
    curved: new Map(),
    locks: [],
  };
  let before: IBefore | null = null;
  let { edition } = props;
  // Those of this edition for the next one, up to the first from which nothing can be taken over.
  const legs: IEditionLeg[] = [];
  // Ids of the bodies that the other edition has moved in the same way up to the end of these, `null` before the first.
  let alike: ReadonlySet<string> | null = null;
  const flights: IKeptFlights = openFlights(props.flights);
  // Where each body, by its id, goes on as the other edition has moved it. It does so until a leg plays it anew.
  const lent = new Map<string, IAutoMovieMotionInterval[]>();
  const remembered = new Map<string, IAutoMovieStagedBody.ITieChange[]>();
  const unread: unreadParts.IPart[] = [];
  let present: ILegFound | null = null;
  for (;;) {
    const answer: INext | IAutoMovieStagingResult<IPlayedLegs, IPlayedLegs.IFailed> = playOne(
      next,
      before,
    );
    if ("success" in answer) {
      closeFlights({ flights, edition: props.flights, lent, isWhole: answer.success });
      return answer;
    }
    ({ leg: next, before } = answer);
  }

  /** Play one leg, and answer the next one or the whole. */
  function playOne(
    begun: AutoMovieKinematicsStepPlaying.ILeg,
    last: IBefore | null,
  ): INext | IAutoMovieStagingResult<IPlayedLegs, IPlayedLegs.IFailed> {
    passes.debit?.("occurrences");
    const got: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead, AutoMovieKinematicsStepPlaying.ILegRead | null> = props.read(
      begun.decided,
    );
    const reading: AutoMovieKinematicsStepPlaying.ILegRead | null = got.value;
    const fail = (
      atReading: AutoMovieKinematicsStepPlaying.ILegRead | null,
      extra: readonly AutoMovieKinematicsStepPlaying.IFinding[],
    ): Extract<IAutoMovieStagingResult<IPlayedLegs, IPlayedLegs.IFailed>, { readonly success: false }> => {
      const accumulated: AutoMovieKinematicsStepPlaying.IFinding[] = [
        ...AutoMovieKinematicsFindingPlacing.read(got),
        ...settled,
        ...extra,
      ];
      let prefix: IPlayedLegs | undefined;
      if (last !== null) {
        const prefixTimed = last.declared.timed;
        const prefixFinished = last.declared.finished;
        const prefixRuns = prefixFinished.loose.flatMap((course) => course.stopped);
        const prefixWritten: Written = write(
          prefixTimed,
          prefixFinished.movement,
          prefixRuns,
          begun.second,
          remembered.size
            ? last.staging.bodies.map(({ id }) => remembered.get(id) ?? [])
            : undefined,
        );
        const prefixWriteFindings = placeTold(
          last.staging,
          prefixTimed,
          AutoMovieKinematicsFindingPlacing.read(prefixWritten).map((finding) => ({
            finding,
            second: null,
          })),
        ).map(({ finding }) => finding);
        accumulated.push(
          ...prefixFinished.told.map(({ finding }) => finding),
          ...prefixRuns.flatMap((run) => run.findings ?? []),
          ...prefixWriteFindings,
        );
        if (prefixWritten.value !== null) {
          const prefixFindings = AutoMovieKinematicsFindingPlacing.distinct(accumulated);
          prefix = {
            timed: prefixTimed,
            played: {
              type: "played",
              movement: prefixFinished.movement,
              tracks: prefixTimed.tracks,
              checked: {
                untested: prefixFinished.untested,
                violations: prefixFinished.violations,
                spans: [],
                answers: { requirements: [], supports: [], clearances: [] },
              },
              held: prefixFinished.held,
              rounds: prefixFinished.rounds,
              assumed: prefixFinished.assumed,
            },
            measured: [],
            // Behind its own legs a corrected edition can go on with those of the other one.
            legs: [...legs, ...edition.slice(legs.length).map((leg) => openOthers(leg, alike))],
            flights,
            loose: prefixRuns,
            motion: markUnread(prefixWritten.value, unread),
            findings: prefixFindings,
          };
        }
      }
      const distinct = AutoMovieKinematicsFindingPlacing.distinct(accumulated);
      const errors = distinct.filter(({ severity }) => severity === "error");
      const warnings = distinct.filter(({ severity }) => severity !== "error");
      return {
        success: false,
        value: { reading: atReading, ...(prefix !== undefined && { prefix }) },
        errors,
        ...(warnings.length > 0 && { warnings }),
      };
    };
    if (reading === null) return fail(null, []);
    const ties: AutoMovieKinematicsStepPlaying.ILegTies | null = begun.ties ??
      firstTies(reading.staging);
    const { staging, leg } = markLocks(
      reading.staging,
      ties === null ? begun : { ...begun, ties },
    );
    let bound: AutoMovieKinematicsStepPlaying.ITimed["staging"] | null = null;
    let unbound: AutoMovieKinematicsStepPlaying.ITimed["staging"];
    /** The times with the rigs as they are declared. All of a leg are bound in one way, so one staging gives one. */
    const declare = (
      timed: AutoMovieKinematicsStepPlaying.ITimed,
    ): AutoMovieKinematicsStepPlaying.ITimed => {
      const { rigs, ...rest } = timed;
      if (rigs === undefined) return timed;
      if (bound !== timed.staging) {
        bound = timed.staging;
        unbound = AutoMovieKinematicsStagingOpening.declareRigs(timed);
      }
      return { ...rest, staging: unbound };
    };
    const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(
      staging,
    );
    const state: AutoMovieKinematicsStepPlaying.IPassState =
      last === null
        ? { durations: [], limits: new Map(), wanted: [], counts: new Map() }
        : {
            ...carryState({
              from: last.staging, to: staging, state: AutoMovieKinematicsTouchFinding.drop(last.state, last.staging), passed: leg.passed, begin: keys.indexOf(leg.by!),
            }),
            touches: carryTouches({ touches: last.state.touches ?? [], from: last.staging, to: staging, second: leg.second }),
            ...(last.isMet ? { counts: last.state.counts } : {}),
          };

    // The leg is opened anew each time that its seconds were set, and the last one counts.
    let opened: IBegunLeg | null = null;
    let kept: IKeptLeg | null = null;
    // A rig whose ties change is another one in each leg, so its staging is played as a whole.
    const depth: number = last === null ? 0 : last.depth + 1;
    const known: IEditionLeg | null = ties === null && Object.is(edition[depth]?.second, leg.second)
      ? edition[depth]!
      : null;
    // The same leg has the same number and is read alike, so what an earlier play of it has found keeps its numbers.
    const here: ILegFound = present?.depth === depth ? present : { depth, looks: null };
    present = here;
    const locks = new Set(
      leg.locks.filter(({ second }) => second === leg.second).map(
        ({ lock }) => lock,
      ),
    );
    let numbered: typeof staging | undefined;
    let numbers: Parameters<typeof openLeg>[0]["numbers"];
    const open: AutoMovieKinematicsStepPlaying.ILegAsked["open"] = (timed) => {
      const declared: AutoMovieKinematicsStepPlaying.ITimed = declare(timed);
      if (last && numbered !== declared.staging) {
        numbered = declared.staging;
        const forward = numbersBetween(last.declared.timed.staging, numbered);
        const previous: Int32Array = new Int32Array(numbered.statements.length).fill(
          -1,
        );
        forward.statements.forEach((now, earlier) => {
          if (now >= 0) previous[now] = earlier;
        });
        numbers = {
          forward,
          previous,
          moment: leg.by === null ? 0 : (numbered === staging
            ? keys
            : AutoMovieKinematicsStagingNaming.nameMoments(numbered)).indexOf(leg.by),
          locked: locks.size === 0 ? [] : numbered.statements.flatMap((
            { address },
            number,
          ) =>
            locks.has(AutoMovieKinematicsStagingNaming.nameAddress(address)) ? [number] : []),
        };
      }
      opened = openLeg({
        numbers,
        before: last?.declared ?? null,
        timed: declared,
        requests: timed.requests,
        leg,
      });
      if (known === null) return opened.opened;
      kept = openEdition(known, declared, opened, last?.alike ?? null);
      return kept.opened;
    };
    const missed = new Map<IAutoMovieResolvedStatement, IAutoMovieMotionInterval>();
    let clock: AutoMovieKinematicsStepPlaying.ITimed | undefined;
    const decide = (
      timed: AutoMovieKinematicsStepPlaying.ITimed,
      loose: readonly AutoMovieKinematicsLooseStopping.ILooseLeg[],
      done: ReadonlySet<number>,
      motion: () => IAutoMovieStagedMotion | null,
      cap: number = horizon,
      finished?: Float64Array,
    ) => {
      if (
        clock?.schedule !== timed.schedule ||
        clock.staging !== timed.staging ||
        clock.tracks !== timed.tracks
      )
        missed.clear();
      clock = timed;
      return nextDecision({
        debit: passes.debit,
        plan,
        missed,
        keys,
        staging,
        timed,
        cut: timed.cut,
        motion,
        leg,
        finished: finished ?? finishedSeconds(timed, loose, done),
        horizon: cap,
      });
    };
    const engaged: AutoMovieKinematicsStepPlaying.ILegRead["staging"] = engageBodies(
      staging,
      ties,
      openedOf(staging, last?.declared.state ?? null),
    );
    const plan = planLegOperations(engaged, reading.reads, leg, horizon, point, staging.bodies);
    const horizonPlan = preparePlannedHorizon({
      staging, leg, keys, horizon: plan.solveUntil, plan,
    });
    /** The second up to which a draft is read before the plan decides something. Absent, up to its end. */
    const endOfDraft = (
      { schedule: { seconds } }: AutoMovieKinematicsStepPlaying.ITimed,
      planned: number,
    ): number | undefined => planned < Infinity
      ? Math.min(seconds[1]!, planned + staging.staging.tolerance.time)
      : undefined;
    let lastAt: AutoMovieKinematicsStepPlaying.ITimed | undefined;
    let lastDeclared: AutoMovieKinematicsStepPlaying.ITimed | undefined;
    let lastPlanned: { readonly second: number; readonly hasDynamic: boolean } | undefined;
    // What the last step has ended with. When nothing was played behind it, that is the answer of the leg.
    let lastFound = null as IFoundAtEnd | null;
    const answer: IAutoMovieStagingResult<ILegPlayed> = props.play({
      staging: engaged,
      ...(engaged === staging ? {} : { rigs: staging.bodies.map(({ rig }) => rig) }),
      reads: reading.reads,
      passes: { ...passes, flights },
      leg,
      state,
      open,
      ends: ({ timed: at, movement, loose, done }, finished) => {
        if (at !== lastAt) {
          lastAt = at;
          lastDeclared = declare(at);
          lastPlanned = horizonPlan.read({
            timed: lastDeclared,
            cut: lastDeclared.cut,
          });
        }
        const timed: AutoMovieKinematicsStepPlaying.ITimed = lastDeclared!;
        const planned = lastPlanned!;
        if (!planned.hasDynamic) return planned.second;
        const runs: readonly AutoMovieKinematicsLooseStopping.ILooseRun[] = [...(opened?.opened.loose ?? []), ...loose].flatMap(
          (one) => one.runs,
        );
        const draftEnd: number | undefined = endOfDraft(timed, planned.second);
        if (isOfEnd(lastFound, timed, movement.pieces, loose, runs, done, planned.second, finished))
          return Math.min(planned.second, lastFound.answer.value?.second ?? Infinity);
        const answer: ReturnType<typeof nextDecision> = decide(
          timed,
          loose,
          done,
          () => draft(timed, movement, runs, draftEnd, ties === null ? leg.second : undefined).value,
          planned.second,
          finished,
        );
        lastFound = {
          answer, timed, pieces: movement.pieces, runs, done: new Set(done),
          groups: loose.map((one) => one.request), cap: planned.second,
          finished: finished?.slice(),
        };
        return Math.min(planned.second, answer.value?.second ?? Infinity);
      },
    }, here.looks ?? earlierLooks(known, staging), plan);
    if (!answer.success) return fail(reading, AutoMovieKinematicsFindingPlacing.read(answer));
    // Other states of its ties give a rig other couplings, and a look does not compare these.
    if (ties === null) here.looks = answer.value.looks;
    const { played, loose, done, told, met } = answer.value;
    const plain: IBegunLeg = opened!;
    const taken: IKeptLeg | null = kept as IKeptLeg | null;
    const behind: IFinished | null = taken?.behind ?? null;
    const { bodies } = (taken ?? plain).opened;
    // A body that kept its way knows nothing of what a new run gives it, so the leg is played again with it.
    const pushed: ReadonlySet<number> = new Set(
      loose.flatMap(({ runs }) =>
        runs.flatMap(({ loads }) => loads.map(({ body }) => body)).filter(
          (body) => !bodies.has(body) && !staging.bodies[body]!.fixed,
        ),
      ),
    );
    if ([...pushed].some((body) => plain.opened.bodies.has(body)))
      return withoutEdition();
    if (last !== null && pushed.size > 0)
      return {
        leg: begun,
        before: {
          ...last,
          declared: { ...last.declared, open: new Set([...last.declared.open, ...Array.from(pushed, (
            body,
          ) => staging.bodies[body]!.id)]) },
        },
      };
    const timed: AutoMovieKinematicsStepPlaying.ITimed = {
      ...declare(answer.value.timed),
      tracks: played.tracks,
    };
    // A later reading can renumber the bodies. Locate new findings now, but
    // let cutFinished select the run before reporting anything about it.
    const placesOf: ReturnType<typeof preparePlaces> = preparePlaces(staging);
    const place = (
      remarks: readonly ILegPlayed.IRemark[],
    ): ReturnType<typeof placeTold> => placeTold(
      staging,
      timed,
      remarks,
      placesOf,
    );
    const placeRun = (
      run: AutoMovieKinematicsLooseStopping.ILooseRun,
    ): AutoMovieKinematicsLooseStopping.ILooseRun => {
      if (run.findings === undefined) return run;
      const remarks = run.findings.map((finding) => ({
        finding,
        second: run.interval.start,
      }));
      return { ...run, findings: place(remarks).map(({ finding }) => finding) };
    };
    const own: IFinished = {
      movement: played.movement,
      loose: coursesOfLegs(
        timed,
        staging.leftOut === undefined
          ? loose
          : loose.map((one) => ({
              ...one,
              runs: one.runs.map(placeRun),
            })),
      ),
      held: played.held,
      rounds: played.rounds,
      assumed: played.assumed,
      untested: played.checked.untested,
      violations: played.checked.violations,
      told: place(told),
    };
    const given: IFinished = behind === null
      ? own
      : orderFinished(
          joinFinished({
            front: behind,
            behind: own,
            timed,
            bodies,
            second: -Infinity,
          }),
          timed,
        );
    const whole: IFinished = joinBehind(plain, timed, leg.second, given);
    const undone: ReadonlySet<string> = new Set([
      ...taken?.undone ?? [],
      ...[...timed.steps.entries()].flatMap(([step, { stretches, runs }]) =>
        done.has(step)
          ? []
          : [
              ...stretches.map(({ body }) => body),
              ...runs.flatMap(({ request }) => loose[request]!.request.members.map((
                { part },
              ) => part.body)),
            ].map((body) => timed.staging.bodies[body]!.id),
      ),
    ]);

    const runs: readonly AutoMovieKinematicsLooseStopping.ILooseRun[] = whole.loose.flatMap(
      (course) => course.runs,
    );
    const planned: number = horizonPlan.read({ timed, cut: timed.cut }).second;
    const motion = (): IAutoMovieStagedMotion | null =>
      draft(
        timed,
        whole.movement,
        runs,
        endOfDraft(timed, planned),
        ties === null ? leg.second : undefined,
      ).value;
    const planning: ReturnType<typeof nextDecision> = isOfEnd(
      lastFound,
      timed,
      whole.movement.pieces,
      loose,
      runs,
      done,
      Math.min(planned, met ?? Infinity),
    )
      ? lastFound.answer
      : decide(timed, loose, done, motion, Math.min(horizon, met ?? Infinity));
    const lastSecond: number = timed.schedule.seconds[1]!;
    const rightAtHorizon: boolean = wantsRightAtHorizon && horizon < lastSecond;
    // Where bodies meet before anything is decided, the movement behind that second is not the one that is played.
    const isMet: boolean = met !== null &&
      (rightAtHorizon ? met <= horizon : met < horizon) &&
      met < (planning.value?.second ??
      Infinity);
    const found: ReturnType<typeof nextDecision> = isMet
      ? { success: true, value: { second: met!, moments: [], locks: [] } }
      : planning;
    const other: AutoMovieKinematicsStepPlaying.ILegTies | null = ties === null
      ? null
      : readBegunTies({
          staging,
          seconds: timed.schedule.seconds,
          ties,
          motion,
          from: leg.second,
          until: Math.min(found.value?.second ?? Infinity, planned),
        });
    if (other !== null) return { leg: { ...begun, ties: other }, before: last };
    const ending: number = found.value !== null &&
      (rightAtHorizon ? found.value.second <= horizon : found.value.second < horizon)
      ? found.value.second
      : Infinity;
    // Which work is left out hangs on the end, so what a leg with another end has given is not the same.
    if (behind !== null && known!.end !== ending) return withoutEdition();
    const writeEnd: number | undefined = horizon < lastSecond
      ? (rightAtHorizon
          ? Math.min(lastSecond, horizon + timed.staging.staging.tolerance.time)
          : horizon)
      : undefined;
    const effectiveEnd: number = writeEnd ?? horizon;
    // The leg is accepted. A body that begins in it is played, or taken over where it was not asked or nothing was played.
    for (const body of plain.opened.bodies) {
      const { id } = staging.bodies[body]!;
      const isLent: boolean = answer.value.written !== undefined || !bodies.has(body);
      const spans: IAutoMovieMotionInterval[] = lent.get(id) ?? [];
      const last: IAutoMovieMotionInterval | undefined = spans.at(-1);
      if (isLent === (last?.end === Infinity)) continue;
      if (isLent) lent.set(id, [...spans, { start: leg.second, end: Infinity }]);
      else spans[spans.length - 1] = { start: last!.start, end: leg.second };
    }
    // Keep only accepted legs. A replay while the initial pose is being found has no history.
    if (timed.demand)
      unread.push(...unreadParts(timed, leg.second, Math.min(ending, effectiveEnd)));
    if (ties)
      for (const { id, from, to } of staging.bodies) {
        const states = ties.states.get(id);
        if (!states) continue;
        const second = Math.max(leg.second, timed.schedule.seconds[from]!);
        if (second >= Math.min(ending, horizon, timed.schedule.seconds[to]!)) continue;
        const history = remembered.get(id);
        if (!history) remembered.set(id, [{ second, states }]);
        else {
          const previous = history.at(-1)!.states;
          if (states.some(({ engaged, at, caught }, i) =>
            engaged !== previous[i]!.engaged || at !== previous[i]!.at || caught !== previous[i]!.caught))
            history.push({ second, states });
        }
      }
    if (
      legs.length === depth &&
      ties === null &&
      given.told.every((
      { bodies: spoken },
    ) => spoken.length > 0)
    ) {
      alike = taken?.alike ?? new Set();
      legs.push({
        timed,
        second: leg.second,
        end: ending,
        begun: new Set(Array.from(plain.opened.bodies, (body) => staging.bodies[body]!.id)),
        behind: given,
        undone,
        open: new Set([
          ...[
            ...(answer.value.state.touches ?? []).flatMap(({ a, b }) => [a.body, b.body]),
            ...loose.flatMap(({ runs: all }) => all.flatMap(({ loads }) => loads.map((
              { body },
            ) => body))),
          ].map((body) => staging.bodies[body]!).filter(({ fixed, rig }) => !fixed || rig.coordinates.length > 0).map((
            { id },
          ) => id),
        ]),
        looks: answer.value.looks,
      });
    }
    settled.push(
      ...place(AutoMovieKinematicsFindingPlacing.read(found).map((finding) => ({ finding, second: null }))).map((
        { finding },
      ) => finding),
    );
    const decision: AutoMovieKinematicsStepPlaying.IDecision | null = ending < Infinity
      ? found.value
      : null;
    if (decision === null) {
      const written: Written = answer.value.written
        ? { success: true, value: answer.value.written }
        : write(
            timed,
            whole.movement,
            runs,
            writeEnd,
            remembered.size ? staging.bodies.map(({ id }) => remembered.get(id) ?? []) : undefined,
            pointOnly && point !== null ? point : undefined,
          );
      if (written.value === null)
        return fail(
          reading,
          place(AutoMovieKinematicsFindingPlacing.read(written).map((finding) => ({ finding, second: null }))).map(
            ({ finding }) => finding,
          ),
        );
      const faults: readonly AutoMovieKinematicsStepPlaying.IFinding[] = place(AutoMovieKinematicsFindingPlacing.read(written).map((
        finding,
      ) => ({ finding, second: null }))).map(
        ({ finding }) => finding,
      );
      const { movement, held, rounds, assumed, untested, violations } = whole;
      const looseBodies: ReadonlySet<number> = new Set([
        ...runs.flatMap((run) => [
          ...run.pieces.map(({ body }) => body),
          ...run.loose.map(({ body }) => body),
        ]),
        ...loose.flatMap(({ request }) =>
          Array.from(AutoMovieKinematicsStagingNaming.bodiesOfRequest(request)),
        ),
      ]);
      const preservedMeasured = last === null && writeEnd === undefined
        ? looseBodies.size === 0
          ? answer.value.measured
          : answer.value.measured.filter(
              ({ clearance: { a, b } }) => !looseBodies.has(a.body) && !looseBodies.has(b.body),
            )
        : [];
      return {
        success: true,
        value: {
          timed,
          played: {
            type: "played",
            movement,
            tracks: played.tracks,
            checked: { ...played.checked, untested, violations },
            held,
            rounds,
            assumed,
          },
          measured: preservedMeasured,
          ...(missed.size > 0 && {
            missedEvents: timed.staging.statements.flatMap((
              event,
              statement,
            ) => {
              const interval = missed.get(event);
              return interval ? [{ statement, interval }] : [];
            }),
          }),
          legs,
          flights,
          loose: runs,
          motion: markUnread(written.value, unread),
          findings: AutoMovieKinematicsFindingPlacing.distinct([
            ...AutoMovieKinematicsFindingPlacing.read(got),
            ...settled,
            ...whole.told.map(({ finding }) => finding),
            ...runs.flatMap((run) => run.findings ?? []),
            ...faults,
          ]),
        },
      };
    }

    const { second } = decision;
    const courses = AutoMovieKinematicsLooseStopping.stop(
      timed,
      whole.movement,
      whole.loose,
      loose.map(({ request }) => request),
      second,
      leg.by,
    );
    const finished: IFinished = {
      ...whole,
      loose: staging.leftOut === undefined ? courses : courses.map((course) => {
        // Runs that ended before the decision already use declared places.
        const last = course.stopped.at(-1);
        if (
          last === undefined || last.findings === undefined || course.runs.includes(last)
        )
          return course;
        return { ...course, stopped: [...course.stopped.slice(0, -1), placeRun(last)] };
      }),
    };
    const stopped: readonly AutoMovieKinematicsLooseStopping.ILooseRun[] = finished.loose.flatMap(
      (course) => course.stopped,
    );
    const reached: Written = draft(
      timed,
      {
        ...whole.movement,
        pieces: AutoMovieKinematicsMovementJoining.layRuns(
          whole.movement.pieces,
          stopped,
        ),
      },
      stopped,
      second,
    );
    if (reached.value === null)
      return fail(
        reading,
        place(AutoMovieKinematicsFindingPlacing.read(reached).map((finding) => ({ finding, second }))).map(
          ({ finding }) => finding,
        ),
      );
    const there: IAutoMovieStagingResult<IAutoMovieStagedState, IAutoMovieStagedState | null> = AutoMovieKinematicsMotionPlaying.state(
      {
        motion: reached.value,
        second,
        side: "left",
      },
    );
    if (there.value === null)
      return fail(
        reading,
        place([
          ...AutoMovieKinematicsFindingPlacing.read(reached),
          ...AutoMovieKinematicsFindingPlacing.read(there),
        ].map((finding) => ({ finding, second }))).map(({ finding }) => finding),
      );
    const decided: ReturnType<typeof decideAt> = decideAt({
      debit: passes.debit,
      staging,
      timed,
      motion: reached.value,
      decision,
    });
    settled.push(
      ...place([
        ...AutoMovieKinematicsFindingPlacing.read(reached),
        ...AutoMovieKinematicsFindingPlacing.read(there),
        ...AutoMovieKinematicsFindingPlacing.read(decided),
      ].map((finding) => ({ finding, second }))).map(
        ({ finding }) => finding,
      ),
    );
    return {
      leg: {
        ...passMoments({ staging, keys, seconds: timed.schedule.seconds, curved: timed.curved, decision, leg }),
        second,
        by: decision.moments.length === 0
          ? null
          : keys[decision.moments[0]!.moment]!,
        decided: [...leg.decided, ...decided.value],
        locks: [...leg.locks, ...decision.locks],
        ...(isMet ? { meets: [...leg.meets ?? [], second] } : leg.meets === undefined ? {} : { meets: leg.meets }),
        ...(ties === null ? {} : { ties: passTies({ staging, ties, decision, state: there.value }) }),
      },
      before: {
        staging,
        state: answer.value.state,
        isMet,
        depth,
        alike: taken?.alike ?? new Set(),
        declared: {
          timed,
          finished,
          open: undone,
          touches: answer.value.state.touches ?? [],
          state: there.value,
        },
      },
    };

    /** Play the leg again. No movement that the other edition gave holds in it, and so in none behind it. */
    function withoutEdition(): INext {
      edition = [];
      return { leg: begun, before: last };
    }
  }
}

/** The leg that is played next. Without `before` it is the first one once more. */
interface INext {
  readonly leg: AutoMovieKinematicsStepPlaying.ILeg;
  readonly before: IBefore | null;
}

/** What one leg leaves to the next one. */
interface IBefore {
  /** The reading in whose numbers it was played. */
  readonly staging: AutoMovieKinematicsStepPlaying.ILegRead["staging"];

  /** What its rounds have found. */
  readonly state: AutoMovieKinematicsStepPlaying.IPassState;

  /** Whether bodies that met on the way ended it. The rounds of such touches go on being counted. */
  readonly isMet: boolean;

  /** Its number, 0 for the first one. */
  readonly depth: number;

  /** Ids of the bodies that the other edition has moved in the same way up to its end. */
  readonly alike: ReadonlySet<string>;

  /** The movement at its end. */
  readonly declared: IEndedLeg;
}

/** What the plays of one leg have found, for the case that it is played once more. */
interface ILegFound {
  /** The number of the leg. */
  readonly depth: number;

  /** The looks of its last play, or `null` when nothing can be taken from them. */
  looks: IEditionLeg["looks"] | null;
}

/** A decision with the movement of the leg in which it was found. */
interface IFoundAtEnd {
  readonly answer: ReturnType<typeof nextDecision>;
  readonly pieces: AutoMovieKinematicsStepPlaying.IMovement["pieces"];
  readonly runs: readonly AutoMovieKinematicsLooseStopping.ILooseRun[];

  readonly done: ReadonlySet<number>;
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;
  /** A caller can supply a narrower frontier than the completed steps imply. */
  readonly finished: Float64Array | undefined;
  readonly groups: readonly AutoMovieKinematicsLooseStopping.ILooseLeg["request"][];
  readonly cap: number;
}

/** Compare the cheap boundaries first. A rebuild can then reuse the answer only for identical ordered data. */
function isOfEnd(
  found: IFoundAtEnd | null,
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  pieces: IFoundAtEnd["pieces"],
  loose: readonly AutoMovieKinematicsLooseStopping.ILooseLeg[],
  runs: IFoundAtEnd["runs"],
  done: ReadonlySet<number>,
  cap: number,
  finished?: Float64Array,
): found is IFoundAtEnd {
  if (found === null || found.done.size !== done.size || !Object.is(found.cap, cap) ||
    found.pieces.length !== pieces.length || found.groups.length !== loose.length ||
    runs.length !== found.runs.length) return false;
  for (const step of done) if (!found.done.has(step)) return false;
  if (!sameDraftClock(found.timed, timed, "decision") ||
    loose.some((one, i) => found.groups[i] !== one.request && !sameInput(found.groups[i], one.request))) return false;
  if (found.finished !== undefined || finished !== undefined) {
    const before: Float64Array = found.finished ?? finishedSeconds(timed, loose, done);
    const now: Float64Array = finished ?? finishedSeconds(timed, loose, done);
    if (!sameInput(before, now)) return false;
  }
  return runs.every((run, i) => run === found.runs[i] || sameInput(run, found.runs[i])) &&
    (found.pieces === pieces || sameInput(found.pieces, pieces));
}

/**
 * A leg of the other edition behind legs of this one, for the edition after both.
 *
 * Only a body that both have moved alike up to the leg can go on with it. The next edition moves all others anew in it.
 */
function openOthers(leg: IEditionLeg, alike: ReadonlySet<string> | null): IEditionLeg {
  if (alike === null) return leg;
  const others: readonly string[] = leg.timed.staging.bodies.map(({ id }) => id).filter((id) => !alike.has(id));
  return others.length === 0 ? leg : { ...leg, open: new Set([...leg.open, ...others]) };
}

/**
 * Supply checked looks and solved pose history from a prior edition leg.
 *
 * Inserting or removing instants leaves the other addresses in order. The
 * checks compare their resolved times and phases again. A trailing goal at
 * a new target can also lend earlier solves, subject to the full read check.
 * Extending an existing target keeps only individual pose candidates.
 */
function earlierLooks(
  known: IEditionLeg | null,
  after: IBefore["staging"],
): IEditionLeg["looks"] {
  if (known === null) return [];
  const { bodies, statements } = numbersBetween(known.timed.staging, after);
  if (bodies.length !== after.bodies.length || !bodies.every((number, index) => number === index))
    return [];
  const count: number = after.statements.length;
  const tail = statements.every((number, index) => number === (index < count ? index : -1));
  if (tail && statements.length === count) return known.looks;
  const instants = statements.length !== count &&
    onlyInstantsShifted(known.timed.staging.statements, after.statements, statements);
  if (!tail && !instants) return [];
  const previous = known.timed.staging.statements;
  const common = Math.min(previous.length, count);
  const longer = previous.length > count ? previous : after.statements;
  const { seconds } = known.timed.schedule;
  const occupied = new Set<number>();
  for (let i = 0; i < common; ++i) {
    const one = previous[i]!;
    if (one.statement.type === "goal" || one.statement.type === "keys")
      occupied.add(seconds[one.from]!);
  }
  const prefix = tail && longer.slice(common).every(({ statement, from, to }) =>
    statement.type === "goal" && from === to && (seconds[from] ?? Infinity) < Infinity &&
    !occupied.has(seconds[from]!));
  return known.looks.map(({ looks, solved, clearances }) => ({
    looks: instants ? looks : new Map(),
    ...(instants && clearances !== undefined && { clearances }),
    solved: {
      ...(!prefix && { componentsOnly: true as const }),
      targets: solved.targets, spans: solved.spans, folds: [],
    },
  }));
}

/** Walk both declaration orders, skipping only added or removed instants. */
function onlyInstantsShifted(
  before: readonly IAutoMovieResolvedStatement[],
  after: readonly IAutoMovieResolvedStatement[],
  numbers: Int32Array,
): boolean {
  let next = 0;
  for (const [index, number] of numbers.entries()) {
    if (number < 0) {
      if (before[index]!.statement.type !== "instant") return false;
      continue;
    }
    if (number < next) return false;
    while (next < number)
      if (after[next++]!.statement.type !== "instant") return false;
    ++next;
  }
  while (next < after.length)
    if (after[next++]!.statement.type !== "instant") return false;
  return true;
}

type Written = IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>;
