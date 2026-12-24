import type { IAutoMovieStagingReportRound, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking, AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { IMovement } from "./IMovement";
import type { IPlayed } from "./IPlayed";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { correctSpans } from "./correctSpans";
import { firstWay } from "./firstWay";
import { layBase } from "./layBase";
import { leadTargets } from "./leadTargets";
import { ledInStep } from "./ledInStep";
import { placeRests } from "./placeRests";
import { playMovement } from "./playMovement";
import { refuseUnplaced } from "./refuseUnplaced";
import { stagingFinding } from "./stagingFinding";

/**
 * Work out the movement of all bodies at the seconds that are known.
 *
 * What is stated is laid once for all. Then each step finishes its bodies on what the
 * steps before it have finished, so nothing is repeated until two bodies agree.
 *
 * Within a step the first way of each root that its mass will carry says where the touches
 * rest, and from then on they are held there.
 */
export function playSteps(declared: ITimed): IAutoMovieStagingResult<IPlayed> {
  const base: ReturnType<typeof layBase> = layBase(declared);
  if (!base.success) return base;
  let timed: ITimed = declared;
  let movement: IMovement = { ...base.value, led: [], corrections: [], masses: [] };
  let checked: AutoMovieKinematicsBaseChecking.IChecked | null = null;
  const knots: ISolvedKnot[] = [];
  const rounds: IAutoMovieStagingReportRound[] = [];
  const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  for (const step of timed.steps.keys()) {
    // @todo Move the masses of these bodies over their contacts and through the air. Until then
    // the first way of their roots is no answer, because no force was asked to carry it.
    const unmoved: ReturnType<typeof ledInStep> = ledInStep(timed, step);
    if (unmoved.length > 0)
      return {
        success: false,
        value: null,
        errors: unmoved.map(({ body, interval: { start } }) =>
          stagingFinding({
            kind: "unsupported",
            segments: ["bodies", body],
            value: timed.staging.bodies[body]!.id,
            expected: "A base, a way or a relation that places the root all the time",
            reason: `From ${start} s only its mass carries ${timed.staging.bodies[body]!.id}, and the engine does not join that movement yet.`,
            fix: "State a base, a way or a relation that places its root.",
          }),
        ),
      };
    const opened: IAutoMovieStagingResult<IMovement> = firstWay(timed, movement, step);
    if (!opened.success) return opened;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(timed, opened.value, step);
    if (!rested.success) return rested;
    if (rested.value !== timed) {
      // A held thing hangs on the numbers that were chosen just now.
      const held: IAutoMovieStagingResult<IMovement> = playMovement(rested.value, opened.value);
      if (!held.success) return held;
      movement = held.value;
    } else movement = opened.value;
    timed = rested.value;

    const led: ReturnType<typeof leadTargets> = leadTargets(timed, movement, step);
    if (!led.success) return led;
    const { targets } = led.value;
    const placed: IAutoMovieStagingResult<null> = refuseUnplaced(timed, step, movement.led, targets);
    if (!placed.success) return placed;
    const corrected: IAutoMovieStagingResult<ICorrected> = correctSpans(timed, led.value.movement, step, targets);
    if (!corrected.success) return corrected;
    ({ movement, checked } = corrected.value);
    const solved: readonly ISolvedKnot[] = corrected.value.works.flatMap((work) => work.knots);
    // A pose that was solved again says itself what stood against a statement.
    knots.push(...targets.map(({ knot }) => knot).filter((knot) => !solved.some((one) => one.second === knot.second)), ...solved);
    rounds.push(...corrected.value.rounds);
    assumed.push(...led.value.assumed);
  }
  if (checked === null) {
    const only: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = checkMovement(timed, movement);
    if (!only.success) return only;
    checked = only.value;
  }
  return { success: true, value: { movement, checked, held: collectHeld(knots), rounds, assumed } };
}
