import { HUMAN_FOOT_PLACES_ANKLE } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_ANKLE";
import { HUMAN_FOOT_PLACES_TOES } from "../../../internal/foot/foot-places/HUMAN_FOOT_PLACES_TOES";
import { humanFootPlacesAnkle } from "../../../internal/foot/foot-places/humanFootPlacesAnkle";

/**
 * The ankle's place along the foot and the toes' ({@link TOES}), read on
 * MakeHuman's average bodies along the line from the heel's rearmost to the
 * foot's foremost point.
 */
export namespace AutoMovieHumanFootPlaces {
  /** The ankle's joint centre ahead of the heel, per foot length. */
  export const ANKLE = HUMAN_FOOT_PLACES_ANKLE;

  /**
   * Scale the ankle's place by the caller's length.
   *
   * @param footLength The foot's length, mm.
   * @returns Offset from the heel along the foot's axis, mm.
   */
  export function ankle(footLength: number): number {
    return humanFootPlacesAnkle(footLength);
  }

  /**
   * The toes, medial (the hallux) to lateral: each foremost skin point ahead of
   * the heel along the foot's axis and its end joint across that axis toward
   * the little toe, per foot length.
   *
   * The independent public breadth is applied by the consumer; these ratios are
   * normalized by foot length. Across places are not toe-normal breadths;
   * gap-based width packing is a construction proxy.
   */
  export const TOES = HUMAN_FOOT_PLACES_TOES;
}
