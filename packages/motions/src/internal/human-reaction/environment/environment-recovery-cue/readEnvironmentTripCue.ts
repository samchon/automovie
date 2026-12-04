import { humanFrameForward } from "../../../floor-support/crawl/humanFrameForward";
import { ENVIRONMENT_RECOVERY_CONTACT } from "./ENVIRONMENT_RECOVERY_CONTACT";
import { ENVIRONMENT_RECOVERY_SWING } from "./ENVIRONMENT_RECOVERY_SWING";
import { ENVIRONMENT_TRIP_SHARE } from "./ENVIRONMENT_TRIP_SHARE";
import type { IEnvironmentRecoveryCue } from "./IEnvironmentRecoveryCue";
import { refuseEnvironmentRecoveryCue } from "./refuseEnvironmentRecoveryCue";

/**
 * A trip: the swinging toe within `CONTACT` of the obstruction and moving
 * forward faster than `SWING` hands the body `TRIP_SHARE` of that speed along
 * the heading.
 * Parameter source: The obstruction.
 * Parameter nearest: The toe's distance to it, metres.
 * Parameter forward: The toe's forward speed along the heading, m/s.
 * Parameter yaw: The walker's heading, degrees.
 * Returns: The cue.
 * When the toe is clear of it or not swinging forward.
 */
export function readEnvironmentTripCue(
  source: string,
  nearest: number,
  forward: number,
  yaw: number,
): IEnvironmentRecoveryCue {
  if (nearest > ENVIRONMENT_RECOVERY_CONTACT || forward <= ENVIRONMENT_RECOVERY_SWING)
    throw refuseEnvironmentRecoveryCue(
      "obstacle",
      source,
      "the displayed forward swing is clear of the named object at this cue",
    );
  return {
    source,
    severity: ENVIRONMENT_TRIP_SHARE * forward,
    direction: humanFrameForward(yaw),
  };
}
