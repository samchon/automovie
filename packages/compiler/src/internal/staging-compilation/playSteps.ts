import type { IAutoMovieStagingHeld, IAutoMovieStagingReportRound, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking, AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { IPlayed } from "./IPlayed";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITimed } from "./ITimed";
import type { IWorlds } from "./IWorlds";
import { beginChanged } from "./beginChanged";
import { boundApproaches } from "./boundApproaches";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { findingsOf } from "./findingsOf";
import { firstWay } from "./firstWay";
import { layBase } from "./layBase";
import { leadTargets } from "./leadTargets";
import { liftOverEdges } from "./liftOverEdges";
import { meetContacts } from "./meetContacts";
import { nameSwings } from "./nameSwings";
import { placeRests } from "./placeRests";
import { playMovement } from "./playMovement";
import { settleKept } from "./settleKept";
import { settleSeconds } from "./settleSeconds";
import { settleStep } from "./settleStep";
import { stagingFinding } from "./stagingFinding";
import { startBodies } from "./startBodies";
import { stretchTimes } from "./stretchTimes";
import { tellFree } from "./tellFree";
import { tellUnplaced } from "./tellUnplaced";
import { trackWorlds } from "./trackWorlds";

/** What the steps give at their seconds, with the staging that they have played. */
interface IPlayedSteps extends IPlayed {
  /**
   * The staging at its seconds, before any contact has got its place. It is another one than was
   * handed over only where a frame is read from the played movement, because the one that it asks for
   * cannot be played, and where a change has begun a body, which starts in the world then.
   */
  readonly timed: ITimed;
}

/**
 * Work out the movement of all bodies at the seconds that are known.
 *
 * What is stated is laid once for all, and before it the frames that hang on the seconds alone.
 * Behind it the values are found that a statement keeps from a later moment. Then each step finishes
 * its bodies on what the steps before it have finished, so nothing is repeated until two bodies agree.
 *
 * Within a step the first way of each root that its mass will carry says where the touches
 * rest, and from then on they are held there. The poses at the targets come next. What leaves a
 * contact or comes to one is lifted between them. Then come the masses over the touches, and last the
 * joints that follow both.
 *
 * Before a step sets off, the bodies that a change begins in it get their state from those that end.
 * Then the second of each contact to which it goes is found from the finished movement of its target.
 *
 * A step that asks for other times ends the work at once. The later steps would stand on seconds
 * that no longer hold. The ways between its poses ask first, before its masses, and what its
 * corrected joints need asks after them.
 *
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
 *   movement asks for.
 * @param inside The movements without some statements that this one belongs to, or `null` for the
 *   declared one, which asks for its own.
 */
export function playSteps(
  declared: ITimed,
  state: IPassState,
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
  inside: IWorlds | null = null,
): IAutoMovieStagingResult<IPlayedSteps | IRetimed> {
  const tracked: IAutoMovieStagingResult<ITimed> = trackWorlds(
    declared,
    inside ?? { passes: declared.passes, silent: new Set(), played: new Map(), play: playInside },
  );
  if (!tracked.success) return tracked;
  let timed: ITimed = tracked.value;
  let begun: ITimed = tracked.value;
  const base: ReturnType<typeof layBase> = layBase(timed);
  if (!base.success) return base;
  let movement: IMovement = { ...base.value, led: [], corrections: [], masses: [] };
  // Everything is laid from the begin of the staging on, so nothing counts as finished.
  const settledValues: IAutoMovieStagingResult<ITimed> = settleKept(timed, movement, -Infinity);
  if (!settledValues.success) return settledValues;
  timed = settledValues.value;
  let look: AutoMovieKinematicsBaseChecking.ILast | null = null;
  const knots: ISolvedKnot[] = [];
  const held: IAutoMovieStagingHeld[] = [];
  const rounds: IAutoMovieStagingReportRound[] = [];
  const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  const met: Set<number> = new Set();
  for (const step of timed.steps.keys()) {
    const changed: ReturnType<typeof beginChanged> = beginChanged(timed, movement, step);
    if (!changed.success) return changed;
    ({ timed, movement } = changed.value);
    begun = startBodies(begun, changed.value.starts);
    if (solve !== null) {
      const meeting: ReturnType<typeof meetContacts> = meetContacts(timed, state, step, movement, solve);
      if (meeting.next !== null) return { success: true, value: meeting.next };
      meeting.met.forEach((statement) => met.add(statement));
      rounds.push(...meeting.rounds);
    }
    const opened: IAutoMovieStagingResult<IMovement> = firstWay(timed, movement, step);
    if (!opened.success) return opened;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(timed, opened.value, step);
    if (!rested.success) return rested;
    if (rested.value !== timed) {
      // A held thing hangs on the numbers that were chosen just now.
      const kept: IAutoMovieStagingResult<IMovement> = playMovement(rested.value, opened.value);
      if (!kept.success) return kept;
      movement = kept.value;
    } else movement = opened.value;
    timed = rested.value;

    const led: ReturnType<typeof leadTargets> = leadTargets(timed, movement, step);
    if (!led.success) return led;
    const { targets, plans } = led.value;
    tellUnplaced(timed, step, targets);
    const bounds: IAutoMovieStagingResult<readonly IAskedDuration[]> = boundApproaches(timed, led.value.movement, targets, plans);
    if (!bounds.success) return bounds;
    const lifts: ReturnType<typeof liftOverEdges> = liftOverEdges(timed, led.value.movement, step);
    findingsOf(lifts).forEach(timed.passes.tell);
    const lifted: IAutoMovieStagingResult<IMovement> =
      lifts.value.length === 0
        ? { success: true, value: led.value.movement }
        : playMovement(timed, { ...led.value.movement, corrections: [...led.value.movement.corrections, ...lifts.value] });
    if (!lifted.success) return lifted;
    const settled: IAutoMovieStagingResult<IRetiming> = settleSeconds(timed, state, step, lifted.value.pieces, bounds.value, solve);
    if (!settled.success) return settled;
    if (settled.value.next !== null) return { success: true, value: settled.value.next };
    const corrected: ReturnType<typeof settleStep> = settleStep(timed, lifted.value, step, targets, (violations) =>
      stretchTimes(timed, state, step, violations, solve),
    );
    if (!corrected.success) return corrected;
    if (corrected.value.type === "again") return { success: true, value: corrected.value };
    ({ movement, look } = corrected.value);
    const solved: readonly ISolvedKnot[] = corrected.value.works.flatMap((work) => work.knots);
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
  }
  // The last step looks only at the frames that its own additions move.
  if (look === null || movement.moved.some(({ wanted }) => wanted.some((one) => !look!.wanted.includes(one)))) {
    const only: ReturnType<typeof checkMovement> = checkMovement(timed, movement, look, movement.moved);
    if (!only.success) return only;
    look = only.value;
  }
  // At seconds that stand nobody has looked for a contact.
  if (solve !== null) tellFree(timed, met).forEach(timed.passes.tell);
  movement.added.findings.forEach(timed.passes.tell);
  movement.slips.forEach(timed.passes.tell);
  held.push(...collectHeld(knots));
  held.sort((a, b) => a.second - b.second || a.statement - b.statement);
  return {
    success: true,
    value: { type: "played", timed: begun, movement, tracks: timed.tracks, checked: look.checked, held, rounds, assumed },
  };
}

/** Play a movement that only frames are read from, at the seconds that it has. */
function playInside(own: ITimed, worlds: IWorlds): IAutoMovieStagingResult<IPlayed> {
  const played: ReturnType<typeof playSteps> = playSteps(own, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null, worlds);
  if (!played.success) return played;
  const { value } = played;
  if (value.type === "played") return { success: true, value };
  return {
    success: false,
    value: null,
    errors: [stagingFinding({
      kind: "uncalculated",
      segments: [],
      value: null,
      expected: "A movement at the seconds that stand",
      reason: "It asked for other seconds although they stand.",
      fix: "Report this staging. The engine is at fault and not the statement.",
    })],
  };
}
