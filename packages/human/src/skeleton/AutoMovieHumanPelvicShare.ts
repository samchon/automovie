import * as implementation from "../internal/anatomical-support/humanPelvicShare";

/**
 * The lumbopelvic share of a hip flexion: the groin piece's carrier.
 *
 * A clinical hip flexion is read between the thigh and the trunk, and the
 * pelvis carries a share of it by turning back: between a quarter and a third,
 * from the start of the movement (Bohannon 1985). The pelvis turns as far as
 * the other hip's extension lets the other thigh keep its place; the skeleton
 * hands the turn back to the spine and both thighs, so every requested
 * direction holds while the pelvis and its skin turn.
 */
export namespace AutoMovieHumanPelvicShare {
  /**
   * Dimensionless fraction of clinical hip flexion carried by the pelvis
   * before the opposite hip's extension limit applies. The value is 7/24, the
   * midpoint of one quarter and one third.
   */
  export const SHARE = implementation.SHARE;

  /**
   * Positive nominal hip extension allowance in clinical degrees. Derived from
   * the negative lower bound of the canonical hip flexion channel.
   */
  export const EXTENSION = implementation.EXTENSION;

  /**
   * Read the nonnegative posterior pelvis tilt in degrees given left and right
   * clinical hip flexions. The share of the larger flexion is capped by the
   * other hip's available extension.
   */
  export function tilt(left: number, right: number): number {
    return implementation.tilt(left, right);
  }

  /**
   * Read the hip joint's own flexion in degrees when the other thigh is down.
   * Positive clinical flexion loses the corresponding pelvis share. Extension
   * is carried through.
   */
  export function joint(flexion: number): number {
    return implementation.joint(flexion);
  }
}
