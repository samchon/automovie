import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import * as implementation from "../internal/arm/humanF1NeutralShoulder";

/**
 * F1's shoulder at the neutral, on its own continuous skins.
 *
 * ISB's zero hangs the arm plumb from the shoulder, where it passes through the
 * hip. Neutral-0 holds the arm resting at the side: the least abduction at which
 * the arm's skin clears the trunk's and the leg's, the rule the rigged skeleton
 * applies to its chain rings (`AutoMovieHumanNeutralShoulder`). At each depth
 * under the shoulder the arm must reach no further toward the body than the
 * body's skin stands out there.
 *
 * Here the skins are f1's own families, read at each depth and each place from
 * front to back, so the arm rests against what stands beside it and the thumb,
 * which reaches forward, does not hold the arm off the hip.
 */
export namespace AutoMovieHumanF1NeutralShoulder {
  /** Widths of a bin, mm: depth under the shoulder, and front to back. */
  export const BIN = implementation.BIN;

  /**
   * The gap kept between the two skins, mm. ESTIMATE: more than the sampled
   * rings and the drawn facets stand off the skins.
   */
  export const GAP_MM = implementation.GAP_MM;

  /**
   * The humerus's neutral rotation on the thorax.
   *
   * @param placed The assembly the neutral's skin is built at, the arm straight
   *   below its shoulder and the shoulder and the hip on their reference mounts.
   * @param hip The hip's rotation on the pelvis at the neutral.
   * @param layer Station pitch of the sampled rings, mm.
   * @returns The abduction as a rotation in the thorax's axes.
   */
  export function rotation(
    placed: IAutoMovieHumanF1.IAssembly,
    hip: AutoMovieMatrix3Tuple,
    layer: number,
  ): AutoMovieMatrix3Tuple {
    return implementation.rotation(placed, hip, layer);
  }
}
