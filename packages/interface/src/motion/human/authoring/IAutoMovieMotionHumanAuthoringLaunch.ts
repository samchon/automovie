import type { IAutoMovieMotionPropLaunch } from "../../entity/prop/IAutoMovieMotionPropLaunch";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";

/**
 * A prop the performer sets flying
 * (`IAutoMovieMotionHumanActionPlan.launches`): a throw's release, a toss. Its
 * point and velocity are the held prop's at the release second, which exist
 * only once the act's posture is composed, so the part gives a resolver the
 * act calls once, after composing.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringLaunch {
  /** The variant's tag. */
  type: "launch";

  /** The prop set flying. */
  prop: string;

  /** Seconds since the action's start at which the prop leaves the hand. */
  time: number;

  /**
   * The launch record from the act's composed posture.
   *
   * Read only this performer's posture and the part's own constants: the act
   * calls it while composing, before the performance has placed any partner.
   *
   * @param posture The act's composed posture, modifiers included, at any
   *   second since the action's start.
   * @returns The launch record.
   */
  resolve(
    posture: IAutoMovieMotionHumanPrimitive.Reader,
  ): IAutoMovieMotionPropLaunch;
}
