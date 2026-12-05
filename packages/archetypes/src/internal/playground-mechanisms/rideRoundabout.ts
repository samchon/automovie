import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRoundaboutRide } from "../../architecture/AutoMovieArchetypeRoundaboutRide";

/**
 * A roundabout turned by a pusher on the ride's clock: the disc model
 * (`AutoMovieArchetypeRoundabout.disc`) turns about the spindle by the angle the pusher
 * drives until `release`, then coasts at the angular speed it had at release.
 * Bearing friction over a take's few seconds is neglected (provisional).
 * Parameter placement: The installed roundabout's world placement.
 * Parameter ride: The driven angle and the release second.
 * Returns: The disc's angle and frame on the ride's clock.
 * For a release before the ride starts.
 */
export function rideRoundabout(
  placement: IAutoMovieTransform,
  ride: AutoMovieArchetypeRoundaboutRide.IRideParams,
): AutoMovieArchetypeRoundaboutRide.IRideResult {
  if (ride.release <= RATE)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "roundabout",
      axis: "release",
      value: ride.release,
      feasible: { kind: "range", minimum: RATE, maximum: null, unit: "s" },
      reason: "the pusher releases the disc after the ride starts",
      fix: "give a positive release second",
    });
  const released: number = ride.driven(ride.release);
  const speed: number = (released - ride.driven(ride.release - RATE)) / RATE;
  const spin: (angleDeg: number) => IAutoMovieTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  function angle(t: number): number {
    return t <= ride.release
      ? ride.driven(Math.max(0, t))
      : released + speed * (t - ride.release);
  }
  return {
    speed,
    angle,
    disc: (t: number): IAutoMovieTransform =>
      AutoMovieArchetypeFrame.compose(placement, {
        scale: ONE,
        translation: { x: 0, y: 0, z: 0 },
        rotation: spin(angle(t)),
      }),
  };
}

/**
 * A unit scale: the rides move rigid frames.
 */
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

/**
 * The spindle's axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The step that reads the driven angle's rate at release, seconds.
 */
const RATE: number = 1e-3;
