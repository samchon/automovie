import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinMask } from "./IHumanSkinMask";

/** Rest-surface regions of one generation, independent of pigmentation. */
export interface IHumanSkinRegions {
  /** Oral lining vertices, strictly increasing. Their drawn colour is preserved. */
  readonly lining: Uint32Array;

  /** Reader of the vermilion at any point, or null without lips. */
  readonly vermilion: IHumanLipWeight | null;

  /** Vermilion of both lips at the vertices, excluding the lining. */
  readonly lip: IHumanSkinMask;

  /** Glabrous palms, volar fingers and soles. */
  readonly palm: IHumanSkinMask;

  /**
   * Redness of the cheeks, nose and ears with the mottling of the face, which
   * can fall below zero. Empty without facial landmarks.
   */
  readonly flush: IHumanSkinMask;

  /** Darkness under the eyes. Empty without facial landmarks. */
  readonly shade: IHumanSkinMask;

  /** Nail beds. */
  readonly nail: IHumanSkinMask;

  /** Free edges of the nails. */
  readonly edge: IHumanSkinMask;
}
