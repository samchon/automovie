import { HUMAN_FOOT_PLACES_ANKLE } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_ANKLE";
import { HUMAN_FOOT_PLACES_FOREFOOT } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_FOREFOOT";
import { HUMAN_FOOT_PLACES_TOES } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_TOES";
import { HUMAN_FOOT_PLACES_YAW } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_YAW";
import { humanFootPlacesAnkle } from "../../../internal/foot/foot-places/humanFootPlacesAnkle";
import { humanFootPlacesDorsum } from "../../../internal/foot/foot-places/humanFootPlacesDorsum";

/**
 * The standing foot's observed yaw, ankle skin-loop place, dorsum heights
 * and toe skin reaches ({@link TOES}, from `test_human_estimate_sites`).
 * Their source normalizers differ: body-X projection for ankle/dorsum,
 * rotated heel-to-foremost length for toes.
 *
 * Estimated from the private reference set; no published source found. The
 * reading `test_human_estimate_body_places` aggregates six of the reference
 * feet (f1, f2, m1, m2, where the foot reads) on their horizontal sections:
 * the yaw of the heel's rearmost to the toe's foremost point, toe out, 2.30
 * (SD 1.02) degrees; the ankle loop's centre 0.1706 (SD 0.0326) of the foot's
 * body-X span ahead of the heel; and the dorsum's height, the highest section
 * whose loop spans a body-X place, divided by that same projected span, at
 * the forefoot's projected shares ({@link FOREFOOT}). The dorsum at half that
 * projected span reads 0.209 (SD 0.063). `AutoMovieHumanFootArch` instead uses
 * a published standing ratio, 0.214 of foot length. These distinct length
 * normalizers and station definitions do not establish numeric agreement.
 *
 * Limits: six feet of four people; the sections stand 10 mm apart, so the
 * heights are read to about 0.04 of the foot's length; the replacement stays
 * open. The observed loop centre is not an independently measured ankle
 * joint centre; applying its offset to that joint is a placement assumption.
 * Reusing body-X ratios as rotated along-axis ratios is another assumption,
 * not an exact frame conversion recovered by these aggregates.
 */
export namespace AutoMovieHumanFootPlaces {
  /**
   * Observed heel-to-foremost yaw, toe out, degrees.
   */
  export const YAW = HUMAN_FOOT_PLACES_YAW;

  /**
   * Observed ankle skin-loop vertex-mean X ahead of heel X, per body-X span.
   */
  export const ANKLE = HUMAN_FOOT_PLACES_ANKLE;

  /**
   * Dorsum height per body-X span, at projected shares from heel X.
   */
  export const FOREFOOT = HUMAN_FOOT_PLACES_FOREFOOT;

  /**
   * Scale the observed body-X ankle ratio by the caller's length.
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
   * Scale the observed body-X dorsum profile by the caller's length,
   * linear between rows and held beyond them. Applying its station/value
   * ratios along a rotated axis is a modelling approximation.
   *
   * @param footLength The foot's length, mm.
   * @param share Source projected-span share from the heel, 0.6 to 0.9.
   * @returns Height above the floor, mm.
   */
  export function dorsum(footLength: number, share: number): number {
    return humanFootPlacesDorsum(footLength, share);
  }

  /**
   * The toes' skin reaches, medial (the hallux) to lateral: each foremost point
   * ahead of the heel along the axis from the heel's rearmost to the foot's
   * foremost point, and its first loop's vertex-mean across that axis
   * toward the little toe, per foot length.
   *
   * `test_human_estimate_sites` reads foot-axis projections of horizontal
   * skin loops on four feet, below 25 mm and ahead of 0.7 of the foot's
   * length, each toe's tip the foremost over its
   * sections; SDs: tip 0.021, 0.018, 0.021, 0.020 and
   * 0.013, across 0.008, 0.006, 0.002, 0.007 and 0.008. The sections part six
   * loops per foot on average (SD 1.1), so the feet where they part other
   * than five are left out.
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
