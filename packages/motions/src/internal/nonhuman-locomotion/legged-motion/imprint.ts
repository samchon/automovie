import type { AutoMovieCoreGroundImprint } from "@automovie/core";

import type { AutoMovieMotionLegged } from "../../../primitives/legged/quadruped/AutoMovieMotionLegged";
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
 * @see AutoMovieCoreGroundImprint.prepare
 */
export function imprint<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionLegged.IImprint<Gait, Effector, Link>,
): ReturnType<typeof AutoMovieCoreGroundImprint.prepare> {
  return prepareLeggedImprint(props);
}
