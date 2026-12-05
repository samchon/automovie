import { humanFrameForward } from "../../../floor-support/crawl/humanFrameForward";
import { ENVIRONMENT_RECOVERY_CONTACT } from "./ENVIRONMENT_RECOVERY_CONTACT";
import { ENVIRONMENT_RECOVERY_SWING } from "./ENVIRONMENT_RECOVERY_SWING";
import { ENVIRONMENT_TRIP_SHARE } from "./ENVIRONMENT_TRIP_SHARE";
import type { IEnvironmentRecoveryCue } from "./IEnvironmentRecoveryCue";
import { refuseEnvironmentRecoveryCue } from "./refuseEnvironmentRecoveryCue";

/**
 * Read the trip cue of a swinging toe meeting an obstruction.
 *
 * A toe within `CONTACT` of it, moving forward faster than `SWING`, hands the
 * body `TRIP_SHARE` of that speed along the heading.
 *
 * @param source The obstruction.
 * @param nearest The toe's distance to it, metres.
 * @param forward The toe's forward speed along the heading, m/s.
 * @param yaw The walker's heading, degrees.
 * @returns The cue.
 * @throws When the toe is clear of it or not swinging forward.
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
