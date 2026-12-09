import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE } from "../internal/digit/f1-neutral-thumb/HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE";
import { humanF1NeutralThumbRotation } from "../internal/digit/f1-neutral-thumb/humanF1NeutralThumbRotation";
import type { IHumanNeutralThumbParams } from "../internal/limbs/neutral-thumb/IHumanNeutralThumbParams";

/**
 * F1's thumb carpometacarpal neutral, on its own continuous skins.
 *
 * The thumb's metacarpal frame stands on the hand, whose Y is the third
 * metacarpal's line (`AutoMovieHumanF1Frames`). The identity rotation there is
 * no anatomical neutral: it lays the thumb along the hand's own axis and swings
 * its skin through the thenar and the palm. Neutral-0 holds the thumb adducted,
 * as near the index metacarpal's line as its skin past its root stays out of
 * the hand's (`AutoMovieHumanThumbAdduction`), the rule the rigged skeleton
 * applies to its chain rings (`AutoMovieHumanNeutralThumbCmc`).
 *
 * Here the skins are f1's own families. The thumb's family starts at its
 * carpometacarpal joint and carries the thenar, which stands in the hand; its
 * skin past its root is its rings strictly past its metacarpophalangeal joint. A thumb point is inside the hand when its
 * signed gap to the hand's sheet, at a stationary foot seeded from the nearest
 * sampled hand point, is negative, the sheet's normal oriented away from that
 * sampled ring's centroid. Each candidate turns the thumb rigidly about its
 * joint by the least turn from its reference direction, so the turn keeps the
 * reference's roll about the bone, as `AutoMovieHumanNeutralTurn.straighten`
 * does.
 */
export namespace AutoMovieHumanF1NeutralThumb {
  /** Tangential tolerance of the sheet feet, mm, the production seeds'. */
  export const FOOT_TOLERANCE = HUMAN_F1_NEUTRAL_THUMB_FOOT_TOLERANCE;

  /**
   * The thumb metacarpal's neutral rotation on the hand.
   *
   * @param placed The assembly at the neutral pose with the thumb metacarpal at
   *   its reference rotation and its two hinges straight.
   * @param layer Station pitch of the sampled rings, the construction's layer
   *   spacing, mm.
   * @returns The relative rotation `A_hand^T A_thumb` for the pose.
   * @throws {Error} If the thumb or the hand does not loft to a finite chart.
   * @evidence contracts/development/implementation.md#principled-implementation Applies the rig's Neutral-0 CMC rule through its shared scan to f1's own thumb and hand sheets, with an exact stationary foot for the inside test.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan owner; this function supplies only f1's skins, its clearance test and the frame conversion.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored angle, widened admission or substituted thumb: an unclear scan keeps the reference direction.
   * @evidence contracts/development/common.md#meaningful-documentation Names the inputs' pose premise, the root convention and the inside test.
   * @evidence contracts/development/implementation.md#efficient-algorithms Lofts two families once and stops each candidate at its first inside point.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The rigged skeleton and f1 share `AutoMovieHumanThumbAdduction.line`.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The samples and lofts belong to this call; nothing is retained.
   */
  export function rotation(
    placed: IAutoMovieHumanF1.IAssembly,
    layer: number,
    params?: IHumanNeutralThumbParams,
  ): AutoMovieMatrix3Tuple {
    return humanF1NeutralThumbRotation(placed, layer, params);
  }
}
