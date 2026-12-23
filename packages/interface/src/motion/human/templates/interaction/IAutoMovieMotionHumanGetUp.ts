import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";

/**
 * Getting up from the floor to standing.
 *
 * VanSant (1988, Phys Ther 68:185) describes the rise by the arms, the trunk
 * and the legs. Adults most often rise `symmetric`: the trunk flexes forward out
 * of supine with both hands pushing, through sitting to a squat, and stands. At
 * the other end, `rotation` rolls the body over to face the floor and brings it
 * up through hands and knees and a half kneel. It is the only way up from the
 * front and from the hands and knees.
 *
 * Young adults rise from supine in 2.6 s on average at their own pace (Ulbrich
 * et al. 2000, J Am Geriatr Soc 48:1626).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanGetUp {
  /**
   * One supported key posture along a floor-to-standing route. sit and squat
   * form the symmetric route; prone, quadruped and halfKneel form the rotation
   * route; stood is the terminal upright posture.
   */
  export type Stage =
    | "sit"
    | "squat"
    | "prone"
    | "quadruped"
    | "halfKneel"
    | "stood";

  /** Parameters. */
  export interface IParams {
    /**
     * What the body rises from: lying on the back, lying on the front, sitting
     * on the floor, or `low` on the knees or the hands and knees. `supine` when
     * absent.
     */
    from?: IAutoMovieMotionHumanGetUp.From;

    /**
     * The pattern from the back; `symmetric` when absent. The floor seat always
     * takes `symmetric`, the front and the knees `rotation`.
     */
    pattern?: IAutoMovieMotionHumanGetUp.Pattern;

    /**
     * The foot set forward in the half kneel of the rotation; the performer's
     * dominant foot when absent.
     */
    lead?: "left" | "right";

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** The floor stance the body rises from. */
  export type From = "supine" | "prone" | "seated" | "low";

  /** How the body gets up (VanSant 1988's axial region). */
  export type Pattern = "symmetric" | "rotation";
}
