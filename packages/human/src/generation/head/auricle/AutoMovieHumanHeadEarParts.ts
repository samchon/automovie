import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_EAR_PARTS_INSET } from "../../../internal/head/head-ear-parts/HUMAN_HEAD_EAR_PARTS_INSET";
import { humanHeadEarPartsOf } from "../../../internal/head/head-ear-parts/humanHeadEarPartsOf";

/**
 * Each auricle and the parts inside it, in the ear's own frame
 * (`AutoMovieHumanHeadEarFrame`):
 *
 * | Part                    | Parent    | Join  | Size from                                                                                                            |
 * | ----------------------- | --------- | ----- | -------------------------------------------------------------------------------------------------------------------- |
 * | auricle                 | head mass | merge | `ear.length` along the long axis, `ear.breadth` across, `ear.protrusion` out                                         |
 * | helix                   | auricle   | merge | curved path through the source plate's attachment, top and posterior guides; retained breadth-scaled ridge section |
 * | antihelix and two crura | auricle   | merge | three source paths with an explicit fork; retained breadth-scaled sections and inward distances                    |
 * | concha                  | auricle   | diff  | Cho g-h/b-k reference means and Zhu rim-plane depth, placed in the source plate's own plane                          |
 *
 * Retained relief/path offsets use breadth/31, as their original consumer
 * did. The source paths, oval conchal rim and along placement remain declared
 * modelling conventions, not individual survey predictions. Zhu's female depth
 * means are not a sex-specific law for all adults. Tragus, antitragus, canal
 * trim and lining remain unbuilt requirements.
 */
export namespace AutoMovieHumanHeadEarParts {
  /** Depth of a part's base inside its parent, mm. */
  export const INSET = HUMAN_HEAD_EAR_PARTS_INSET;

  /**
   * Both auricles and their parts.
   *
   * @param plan The landmark skeleton.
   * @param mass The actual original head source shared by this composition.
   * @param ears The two auricles' inputs, world mm.
   * @param tops Each auricle's top height, calibration mm, from its published
   *   place over the tragion.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    tops?: IAutoMovieHumanPair<number>,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadEarPartsOf(plan, mass, ears, tops, attempts);
  }
}
