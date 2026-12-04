import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IPlan } from "../../quadruped-gait/QuadrupedStridePlan";
import type { IFlight } from "../EquineJump";
import { plan } from "../../equine-body-placement/EquinePitch";

import type { IClock } from "./IClock";

/*
 * A planned jump's events on one assembled ride's film clock, and the swings
 * its flight carries.
 */
/**
 * A planned jump's events on the film clock of one assembled ride: the
 * push-off, final hind liftoff, first fore landing and the end of the landing
 * stance, the published jump cues, and the trunk's pitch through them.
 * Parameter flight: The planned flight, or undefined for a ride without a jump.
 * Parameter strides: The assembled stride plan.
 * Parameter centre: The body's rest centre of mass, model metres, about which the
 * trunk turns in flight.
 * Returns: The flight's seconds, cues and trunk pitch; zeros, no cues and no
 * pitch without a jump.
 */
export function of(
  flight: IFlight | undefined,
  strides: IPlan,
  centre: IAutoMovieVector3,
): IClock {
  if (flight === undefined)
    return { push: 0, takeoff: 0, landing: 0, absorb: 0, instants: [] };
  const push: number = strides.secondsAt(flight.push);
  const takeoff: number = strides.secondsAt(flight.takeoff);
  const landing: number = strides.secondsAt(flight.landing);
  const absorb: number = strides.secondsAt(flight.absorb);
  return {
    push,
    takeoff,
    landing,
    absorb,
    pitch: plan(
      { y: centre.y, z: centre.z },
      push,
      takeoff,
      landing,
      absorb,
    ),
    instants: [
      { time: strides.secondsAt(flight.approach), label: "jumpApproach" },
      { time: takeoff, label: "jumpTakeoff" },
      { time: landing, label: "jumpLanding" },
      { time: strides.secondsAt(flight.recovery), label: "jumpRecovery" },
    ],
  };
}
