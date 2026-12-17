import { HUMAN_FOOT_PLACES_ANKLE } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_ANKLE";
import { HUMAN_FOOT_PLACES_TOES } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_TOES";
import { HUMAN_FOOT_PLACES_YAW } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_YAW";
import { humanFootPlacesAnkle } from "../../../internal/foot/foot-places/humanFootPlacesAnkle";

/**
 * The standing foot's yaw, ankle skin-loop place and toe skin reaches
 * ({@link TOES}). All three still await a published source. Their normalizers
 * differ: body-X projection for the ankle, rotated heel-to-foremost length for
 * the toes.
 *
 * The loop centre is not an independently measured ankle joint centre;
 * applying its offset to that joint is a placement assumption. Reusing body-X
 * ratios as rotated along-axis ratios is another assumption, not an exact
 * frame conversion.
 */
export namespace AutoMovieHumanFootPlaces {
  /**
   * Heel-to-foremost yaw, toe out, degrees.
   */
  export const YAW = HUMAN_FOOT_PLACES_YAW;

  /**
   * Ankle skin-loop vertex-mean X ahead of heel X, per body-X span.
   */
  export const ANKLE = HUMAN_FOOT_PLACES_ANKLE;

  /**
   * Scale the body-X ankle ratio by the caller's length.
   * FootInterim uses the result along its rotated axis; that basis transfer
   * and the skin-loop-to-joint transfer are placement assumptions.
   *
   * @param footLength The foot's length, mm.
   * @returns Estimated offset from the heel, mm, in the caller's chosen basis.
   */
  export function ankle(footLength: number): number {
    return humanFootPlacesAnkle(footLength);
  }

  /**
   * The toes' skin reaches, medial (the hallux) to lateral: each foremost point
   * ahead of the heel along the axis from the heel's rearmost to the foot's
   * foremost point, and its first loop's vertex-mean across that axis
   * toward the little toe, per foot length.
   *
   * These are skin observations, not metatarsal heads or MTP/PIP/DIP joint
   * centres. Reusing their across centres for a rig requires a separate
   * placement convention. The independent public breadth is applied by the
   * consumer; these retained ratios are still normalized by foot length.
   * Across means are not toe-normal breadths; gap-based width packing is a
   * construction proxy. Combining the along maximum and first-loop across
   * mean gives a generated apex proxy, not an observed three-dimensional tip.
   */
  export const TOES = HUMAN_FOOT_PLACES_TOES;
}
