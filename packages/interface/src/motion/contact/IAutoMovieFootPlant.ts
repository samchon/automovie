import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * One inclusive run of sampled ground-plus-tolerance contacts and its fixed
 * model-frame solve target. New targets use sampled ground Y; prior-beat
 * opening pins may supply another position. Reach and ROM constraints can leave
 * residual, so the record does not certify exact held contact. Start/end are
 * clip-local seconds, and position is shared with the per-frame targets.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export interface IAutoMovieFootPlant {
  /** The planted foot bone. */
  foot: AutoMovieHumanoidBone;

  /** Inclusive stance-run start, seconds. */
  start: number;

  /** Inclusive stance-run end, seconds. */
  end: number;

  /**
   * Fixed model-frame solve target; ground-snapped unless an opening pin
   * supplied it.
   */
  position: IAutoMovieVector3;

  /**
   * The foot's velocity as the run began, metres per second in the frame of
   * `position`: its sampled displacement over the step from the last swing
   * sample to `start`, divided by that step. Absent when the run opens the
   * sampled clip, because no swing sample precedes it.
   */
  touchdown?: IAutoMovieVector3;
}
