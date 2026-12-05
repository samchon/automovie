import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { humanFrameForward } from "../../../floor-support/crawl/humanFrameForward";
import { ENVIRONMENT_RECOVERY_SLIDE } from "./ENVIRONMENT_RECOVERY_SLIDE";
import { ENVIRONMENT_SLIP_SHARE } from "./ENVIRONMENT_SLIP_SHARE";
import type { IEnvironmentRecoveryCue } from "./IEnvironmentRecoveryCue";
import { refuseEnvironmentRecoveryCue } from "./refuseEnvironmentRecoveryCue";

/**
 * Read the slip cue of a sole whose required friction exceeds the surface's.
 *
 * The body takes `SLIP_SHARE` of its horizontal load relative to the support,
 * scaled by the shortfall `1 - μ / μ_required`, along the slide, or along the
 * heading when it barely slides.
 *
 * @param source The support prop or `floor`.
 * @param relative The load's acceleration relative to the support, m/s².
 * @param carried The sole's velocity relative to the support, m/s.
 * @param coefficient The surface's friction coefficient.
 * @param required The friction the load requires.
 * @param yaw The walker's heading, degrees.
 * @returns The cue.
 * @throws When the surface can still carry the sole.
 */
export function readEnvironmentSlipCue(
  source: string,
  relative: IAutoMovieVector3,
  carried: IAutoMovieVector3,
  coefficient: number,
  required: number,
  yaw: number,
): IEnvironmentRecoveryCue {
  if (required === Infinity || required <= coefficient)
    throw refuseEnvironmentRecoveryCue(
      "coefficient",
      coefficient,
      "the staged surface can still carry the displayed foot at this cue",
    );
  const motion: IAutoMovieVector3 = { x: carried.x, y: 0, z: carried.z };
  return {
    source,
    severity:
      ENVIRONMENT_SLIP_SHARE *
      Math.hypot(relative.x, relative.z) *
      (1 - coefficient / required),
    direction:
      AutoMovieEngineVector3.length(motion) > ENVIRONMENT_RECOVERY_SLIDE
        ? AutoMovieEngineVector3.normalize(motion)
        : humanFrameForward(yaw),
  };
}
