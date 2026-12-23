import type { IAutoMovieGaitCycle } from "../entity/legged/IAutoMovieGaitCycle";
import type { IAutoMovieKeyframe } from "../frame/IAutoMovieKeyframe";

/**
 * A time-based animation clip: an ordered sequence of keyframes over a fixed
 * duration, targeting one skeleton.
 *
 * The engine samples sparse keyframes with their outgoing easing for playback
 * and compilation. Motion validation checks ordered timing, per-keyframe
 * angular changes and declared joint ranges. An export must also resolve the
 * clip against its rig and the requested playback interval.
 *
 * The clip is frame-rate independent: `duration` and keyframe `time`s are in
 * seconds, sampled at whatever fps the consumer renders.
 *
 * @todo Waits for the engine's goal with a start instant, a frame, bounds and a
 *   tolerance. Then that goal replaces the human defaults here.
 */
export interface IAutoMovieMotion {
  /** Stable id so scenes and exports can cite this clip. */
  id: string;

  /** Which skeleton this clip animates. Every keyframe pose targets this rig. */
  skeleton: string;

  /**
   * Total clip length in seconds. Every keyframe time must be within the clip.
   *
   * @exclusiveMinimum 0
   */
  duration: number;

  /**
   * What sampling past `duration` does: `none` clamps to it, `repeat` wraps
   * time modulo it, `mirror` reflects back and forth over it. For `repeat` the
   * author must make the last pose continuous with the first; motion validation
   * does not prove the seam.
   */
  loop: "none" | "repeat" | "mirror";

  /**
   * Keyframes in strictly increasing time order, from the start of the
   * interpolation to its end.
   *
   * @minItems 2
   */
  keyframes: IAutoMovieKeyframe[];

  /**
   * The gait cycle this motion carries ({@link IAutoMovieGaitCycle}), when it
   * was baked from or composed around a cyclic locomotion, lets the beat-end
   * handoff read a stride phase off a non-looping composite. Absent/`null` = no
   * carried cycle; a looping clip can still resume its duration-based phase.
   */
  gaitCycle?: IAutoMovieGaitCycle | null;
}
