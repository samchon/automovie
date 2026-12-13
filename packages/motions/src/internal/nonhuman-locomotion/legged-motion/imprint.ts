import type { AutoMovieEngineGroundImprint } from "@automovie/engine";

import type { AutoMovieMotionLegged } from "../../../legged/AutoMovieMotionLegged";
import { prepareLeggedImprint } from "../prepareLeggedImprint";

/**
 * Prepare persistent marks from selected displayed foot plants.
 *
 * Pass the movement's original ground. Each loaded patch on yielding ground
 * must enclose the displayed sole's contact point at touchdown. That point
 * must lie on the ground within the film's rigid contact bound. The load acts
 * from touchdown until lift-off or the movement's end, whichever is earlier.
 * The impression remains after release. Bind `value.at(second)` once at an
 * earlier or shared film second and pass that ground to a subsequent
 * `move`. Its plants use the heights present at the bound second. A sole in
 * an impression keeps its rest attitude at the stance heading because the
 * imprint surface supplies no normal there.
 *
 * @param props The placed movement, original ground, material and patches.
 * @returns Prepared ground history or null with the contact findings,
 *   followed by the ground model's findings at the original contact indices.
 * @see AutoMovieEngineGroundImprint.prepare
 * @evidence contracts/development/common.md#meaningful-documentation Describes the displayed contact, load window, fixed history cut for later moves and unknown normals at impressions.
 * @evidence contracts/development/implementation.md#principled-implementation Uses the placed effector and the movement's own stance interval, with the original Engine imprint kernel determining material response.
 * @evidence contracts/development/implementation.md#efficient-algorithms Binds selected stances by index, reads one pose per loaded touchdown second and delegates sampling to the prepared ground history.
 */
export function imprint<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionLegged.IImprint<Gait, Effector, Link>,
): ReturnType<typeof AutoMovieEngineGroundImprint.prepare> {
  return prepareLeggedImprint(props);
}
