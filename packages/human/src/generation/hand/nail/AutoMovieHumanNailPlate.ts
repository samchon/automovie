import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { HUMAN_NAIL_PLATE_LENGTH_SHARE } from "../../../internal/digit/nail-plate/HUMAN_NAIL_PLATE_LENGTH_SHARE";
import { HUMAN_NAIL_PLATE_LIFT_SHARE } from "../../../internal/digit/nail-plate/HUMAN_NAIL_PLATE_LIFT_SHARE";
import { HUMAN_NAIL_PLATE_SAG_SHARE } from "../../../internal/digit/nail-plate/HUMAN_NAIL_PLATE_SAG_SHARE";
import { HUMAN_NAIL_PLATE_WIDTH_SHARE } from "../../../internal/digit/nail-plate/HUMAN_NAIL_PLATE_WIDTH_SHARE";
import { humanNailPlateAcross } from "../../../internal/digit/nail-plate/humanNailPlateAcross";
import { humanNailPlatePoint } from "../../../internal/digit/nail-plate/humanNailPlatePoint";
import { humanNailPlateSize } from "../../../internal/digit/nail-plate/humanNailPlateSize";
import type { IHumanNailPlateParams } from "../../../internal/limbs/nails/IHumanNailPlateParams";

/**
 * The nail plate: a thin curved plate on the dorsal side of the distal
 * phalanx, its own piece in its own frame.
 *
 * The plate's frame is not the bone's: its origin is the centre of the
 * plate's root, its `along` the direction of the nail bed (the bone's
 * direction tilted toward the palm by the tilt of the distal phalanx's
 * dorsal surface, which the pad's thickness at the tip raises), its `normal`
 * the dorsal normal of that surface, its `across` completing the frame. On
 * the plate, `u` runs from the root (0) to the free edge (1) and `v` across it
 * from the radial edge (-1) to the ulnar edge (1):
 *
 * ```text
 * p(u, v) = origin + L u along + (W / 2) v across
 *           + (sag (1 - v^2) + lift u^2) normal
 * ```
 *
 * a parabolic transverse arch of rise `sag` (the plate is more curved across
 * than along), and a free edge that lifts by `lift` over the plate's length.
 * It lies on the dorsal sector of the distal phalanx: its origin and normal
 * come from that sector's surface at the plate's root, so the plate sits on
 * the skin by construction and the nail folds' windows (`AutoMovieHumanNailFold`)
 * cover its root and sides.
 *
 * The plate's dimensions are CONVENTIONS, not measurements: the repository and
 * the reference sampling hold no nail source (`docs/anatomy/hand.md`, Open
 * questions). The length is {@link LENGTH_SHARE} of the distal phalanx's
 * length, the width {@link WIDTH_SHARE} of the section's full width there,
 * the arch {@link SAG_SHARE} of the plate's width, the lift {@link LIFT_SHARE}
 * of its length. A source or a read of the references' tip sections replaces
 * them in the quality phase.
 */
export namespace AutoMovieHumanNailPlate {
  /** Plate length over the distal phalanx's length: a convention (adult nails run about half). */
  export const LENGTH_SHARE = HUMAN_NAIL_PLATE_LENGTH_SHARE;

  /** Plate width over the section's full width at the root: a convention. */
  export const WIDTH_SHARE = HUMAN_NAIL_PLATE_WIDTH_SHARE;

  /** Transverse rise over the plate's width: a convention. */
  export const SAG_SHARE = HUMAN_NAIL_PLATE_SAG_SHARE;

  /** Free-edge lift over the plate's length: a convention. */
  export const LIFT_SHARE = HUMAN_NAIL_PLATE_LIFT_SHARE;

  /**
   * The plate's dimensions.
   *
   * @param input The plate's inputs.
   */
  export function size(
    input: IAutoMovieHumanNailPlate.IInput,
    params?: IHumanNailPlateParams,
  ): IAutoMovieHumanNailPlate.ISize {
    return humanNailPlateSize(input, params);
  }

  /**
   * The unit direction across the plate, the third axis of its frame.
   *
   * @param input The plate's inputs.
   */
  export function across(
    input: IAutoMovieHumanNailPlate.IInput,
  ): AutoMovieVector3Tuple {
    return humanNailPlateAcross(input);
  }

  /**
   * A point of the plate.
   *
   * @param input The plate's inputs.
   * @param u Along the plate, 0 at the root and 1 at the free edge.
   * @param v Across it, -1 to 1.
   * @param params The same local proportions supplied to size.
   */
  export function point(
    input: IAutoMovieHumanNailPlate.IInput,
    u: number,
    v: number,
    params?: IHumanNailPlateParams,
  ): AutoMovieVector3Tuple {
    return humanNailPlatePoint(input, u, v, params);
  }
}
