import type { IHumanSkinMask } from "./IHumanSkinMask";

/** Rest-surface regions of one generation, independent of pigmentation. */
export interface IHumanSkinRegions {
  /** Oral lining vertices, strictly increasing. Their drawn colour is preserved. */
  readonly lining: Uint32Array;

  /** Vermilion of both lips, excluding the lining. */
  readonly lip: IHumanSkinMask;

  /** Glabrous palms, volar fingers and soles. */
  readonly palm: IHumanSkinMask;
}
