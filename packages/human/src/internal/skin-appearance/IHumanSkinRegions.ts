import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinMask } from "./IHumanSkinMask";

/** Rest-surface regions of one generation, independent of pigmentation. */
export interface IHumanSkinRegions {
  /** Oral lining vertices, strictly increasing. Their drawn colour is preserved beyond the wet lip. */
  readonly lining: Uint32Array;

  /** Reader of the vermilion at any point, or null without lips. */
  readonly vermilion: IHumanLipWeight | null;

  /** Vermilion of both lips at the vertices, excluding the lining. */
  readonly lip: IHumanSkinMask;

  /** The wet lip: vermilion of the lining's vertices behind the rim. */
  readonly wet: IHumanSkinMask;

  /** Glabrous palms, volar fingers and soles. */
  readonly palm: IHumanSkinMask;

  /**
   * Blood over the ordinary skin: the face, the ears and the joints of the
   * fingers, with the unevenness of the whole skin, which can fall below zero.
   * Empty without facial landmarks.
   */
  readonly flush: IHumanSkinMask;

  /** Unevenness of the melanin on both sides of zero. Empty without facial landmarks. */
  readonly tan: IHumanSkinMask;

  /** Darkness under the eyes. Empty without facial landmarks. */
  readonly shade: IHumanSkinMask;

  /** Nail beds. */
  readonly nail: IHumanSkinMask;

  /** Free edges of the nails. */
  readonly edge: IHumanSkinMask;

  /** Place per vertex between the root of its nail, 0, and the free border, 1; zero elsewhere. */
  readonly nailPlaces: Float32Array;

  /** Square of the place per vertex across its nail, 0 in the middle and 1 at the sides. */
  readonly nailSides: Float32Array;
}
