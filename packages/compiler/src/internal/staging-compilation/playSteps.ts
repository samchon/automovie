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
import { balanceStep } from "./balanceStep";
import { boundApproaches } from "./boundApproaches";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { firstWay } from "./firstWay";
import { layBase } from "./layBase";
import { leadTargets } from "./leadTargets";
import { placeRests } from "./placeRests";
import { playMovement } from "./playMovement";
import { refuseUnplaced } from "./refuseUnplaced";
import { settleSeconds } from "./settleSeconds";
import { stretchTimes } from "./stretchTimes";

/**
 * Work out the movement of all bodies at the seconds that are known.
 *
 * What is stated is laid once for all. Then each step finishes its bodies on what the
 * steps before it have finished, so nothing is repeated until two bodies agree.
 *
 * Within a step the first way of each root that its mass will carry says where the touches
 * rest, and from then on they are held there. The poses at the targets come next, then the
 * masses over the touches, and last the joints that follow both.
 *
 * A step that asks for other times ends the work at once. The later steps would stand on seconds
 * that no longer hold. The ways between its poses ask first, before its masses, and what its
 * corrected joints need asks after them.
 *
 * @param solve Sets the times for a state.
 */
export function playSteps(
  declared: ITimed,
  state: IPassState,
  solve: (state: IPassState) => IAutoMovieStagingResult<ITimed>,
): IAutoMovieStagingResult<IPlayed | IRetimed> {
  const base: ReturnType<typeof layBase> = layBase(declared);
  if (!base.success) return base;
  let timed: ITimed = declared;
  let movement: IMovement = { ...base.value, led: [], corrections: [], masses: [] };
  let checked: AutoMovieKinematicsBaseChecking.IChecked | null = null;
  const knots: ISolvedKnot[] = [];
  const held: IAutoMovieStagingHeld[] = [];
  const rounds: IAutoMovieStagingReportRound[] = [];
  const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  for (const step of timed.steps.keys()) {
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
    const { pieces } = led.value.movement;
    const placed: IAutoMovieStagingResult<null> = refuseUnplaced(timed, step, targets);
    if (!placed.success) return placed;
    const bounds: IAutoMovieStagingResult<readonly IAskedDuration[]> = boundApproaches(timed, pieces, targets, plans);
    if (!bounds.success) return bounds;
    const settled: IAutoMovieStagingResult<IRetiming> = settleSeconds(timed, state, step, pieces, bounds.value, solve);
    if (!settled.success) return settled;
    if (settled.value.next !== null) return { success: true, value: settled.value.next };
    const corrected: ReturnType<typeof balanceStep> = balanceStep(timed, led.value.movement, step, targets, (violations) =>
      stretchTimes(timed, state, step, violations, solve),
    );
    if (!corrected.success) return corrected;
    if (corrected.value.type === "again") return { success: true, value: corrected.value };
    ({ movement, checked } = corrected.value);
    const solved: readonly ISolvedKnot[] = corrected.value.works.flatMap((work) => work.knots);
    // A pose that was solved again says itself what stood against a statement.
    knots.push(...targets.map(({ knot }) => knot).filter((knot) => !solved.some((one) => one.second === knot.second)), ...solved);
    held.push(...corrected.value.held);
    rounds.push(...settled.value.rounds, ...corrected.value.rounds);
    assumed.push(...led.value.assumed);
  }
  if (checked === null) {
    const only: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = checkMovement(timed, movement);
    if (!only.success) return only;
    checked = only.value;
  }
  held.push(...collectHeld(knots));
  held.sort((a, b) => a.second - b.second || a.statement - b.statement);
  return { success: true, value: { type: "played", movement, checked, held, rounds, assumed } };
}
