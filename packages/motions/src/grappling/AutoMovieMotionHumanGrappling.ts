import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { clinch as prepareClinch } from "../internal/clinch/clinch";

/**
 * Grappling action templates: a clinch grip taken on a partner and held. Each
 * prepares its motion once as data.
 */
export namespace AutoMovieMotionHumanGrappling {
  /**
   * Take a clinch grip on a partner within reach, hold it and let go: the
   * two-handed neck tie of Muay Thai (`plum`), or judo's collar and sleeve grip
   * (`collarSleeve`).
   *
   * Each hand reaches its region of the partner, read live on the partner's
   * displayed body, so the grip follows the partner. In the plum both palms
   * lie on the back of the neck, either side of the nape; in the collar and
   * sleeve grip the collar hand closes on the partner's opposite collar and the
   * other on the partner's sleeve at the elbow. The collar hand is the
   * dominant one when `hand` is absent (`AutoMovieMotionHumanDominance`). The
   * approach is the farther hand's aimed movement time to a 5 cm grip
   * (McIntosh et al. 2018), so it shortens with skill and varies by seed; the
   * hold is `hold` seconds, varied by the manner, and the release returns the
   * arms. The feet stay planted. With `under` the hips sink over them until
   * the fulcrum stands at the height of the partner's region on it, held
   * through the grip: a throw's entry (tsukuri).
   *
   * Events: each hand's `grip` and `release`, `ready` (both hands closed,
   * decisive) and `relax` (they let go). A knee may cut in from `ready`, any
   * action from `relax`.
   *
   * @param context The occurrence, with the partner, grip and hold bound.
   * @returns The prepared clinch.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanGrip.on` and `AutoMovieMotionHumanReach.arm` for a
   *   region out of reach, and of `AutoMovieMotionHumanBase.footwork` for a
   *   sink the knees cannot take.
   * @mechanics delegated
   */
  export function clinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClinch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareClinch(context);
  }
}
