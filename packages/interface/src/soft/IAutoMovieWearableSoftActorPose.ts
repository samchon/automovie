import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";

/**
 * One evaluated actor's resolved bone frames at an absolute soft step.
 *
 * @todo Waits for the engine to give the frame of any joint to a soft body.
 *   Then that frame replaces the bone here.
 */
export interface IAutoMovieWearableSoftActorPose {
  /** Stable actor participant identity. */
  actor: string;

  /** Resolved humanoid bones at this boundary. */
  bones: readonly IAutoMovieResolvedBone[];
}
