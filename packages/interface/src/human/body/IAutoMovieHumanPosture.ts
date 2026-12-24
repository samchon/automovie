/**
 * The posture in which a person's body is drawn and bound to the skeleton.
 *
 * It changes no bone's length: other angles turn the same bones. Every motion starts from the clinical
 * zero of the joints whatever this posture is, so it only decides where the skin is shaped. Angles are
 * in degrees and serve both sides alike.
 *
 * Skin that touches in the drawn posture is one piece there. With the arms hung at the sides
 * (`anatomical`) the arm and the trunk may join, and so may the thighs with the legs together. The
 * default stands clear of both.
 */
export interface IAutoMovieHumanPosture {
  /**
   * The posture from which the angles that are left out come:
   *
   * - `a`: arms half raised, elbows half bent, hands at ease, legs a little apart. The default.
   * - `t`: arms level and straight, palms down, legs together.
   * - `anatomical`: arms hung straight with the thumbs forward, legs together: each joint at its zero.
   */
  base?: "a" | "t" | "anatomical";

  /**
   * How far the upper arm is raised to the side, from hanging straight down.
   *
   * @minimum 0
   * @maximum 180
   */
  shoulderAbduction?: number;

  /**
   * Bend of the elbow, forward from the straight arm.
   *
   * @minimum 0
   * @maximum 180
   */
  elbowFlexion?: number;

  /**
   * How far the line from the hip to the ankle leans outward from the plumb.
   *
   * @minimum 0
   * @maximum 90
   */
  hipAbduction?: number;

  /** The fingers. A finger that is left out keeps that of the base. */
  fingers?: Partial<Record<"index" | "middle" | "ring" | "little", IAutoMovieHumanPosture.IFinger>>;

  /** The thumb. A bone that is left out keeps that of the base. */
  thumb?: Partial<Record<"metacarpal" | "proximal" | "distal", IAutoMovieHumanPosture.ITurn>>;
}
export namespace IAutoMovieHumanPosture {
  /** The direction of a bone from the line between the wrist and the knuckle of the middle finger. */
  export interface ITurn {
    /**
     * Turn across the hand, positive to the side of the thumb.
     *
     * @minimum -180
     * @maximum 180
     */
    spread: number;

    /**
     * Turn toward the palm.
     *
     * @minimum -180
     * @maximum 180
     */
    flexion: number;
  }

  /** A finger: the direction of its first bone, and the bends of its two further joints. */
  export interface IFinger extends ITurn {
    /**
     * Bend of the middle joint.
     *
     * @minimum -180
     * @maximum 180
     */
    pip: number;

    /**
     * Bend of the last joint.
     *
     * @minimum -180
     * @maximum 180
     */
    dip: number;
  }
}
