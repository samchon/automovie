import type { AutoMovieCoreGroundImprint } from "@automovie/core";

import type { AutoMovieMotionVehicle } from "../../../primitives/entity/vehicle/AutoMovieMotionVehicle";
import { prepareVehicleImprint } from "../prepareVehicleImprint";

/**
 * Press fixed tyre-track sections from a placed road car.
 *
 * A loaded section on yielding ground must enclose the displayed wheel's
 * lowest tread point at its start. The point must lie on the original road
 * within the rigid contact bound. Use separate authored sections along the
 * route. A section presses at its start and remains after its load ends.
 * Pass the prepared `at` reader as `surface` to a later Ackermann drive to
 * fit its tyre supports on the marked road at each film second.
 *
 * @param props The placed drive, its vehicle sheet and the authored road contacts.
 * @returns Prepared ground history or null with the contact findings,
 *   followed by the ground model's findings at the original contact indices.
 * @see AutoMovieCoreGroundImprint.prepare
 */
export function imprint<Link extends string>(
  props: AutoMovieMotionVehicle.IImprint<Link>,
): ReturnType<typeof AutoMovieCoreGroundImprint.prepare> {
  return prepareVehicleImprint(props);
}
