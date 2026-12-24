import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/** One rest-space cut. The caller owns the meshes and their head transform. */
export interface IHumanScalpHair {
  /** Source shape identity for bind checks at placement. */
  readonly generation: object;

  /**
   * Number of hairs.
   *
   * @type uint32
   * @minimum 1
   */
  readonly guides: number;

  /**
   * Hairs of the head that they stand for.
   *
   * @type uint32
   * @minimum 1
   */
  readonly follicles: number;

  /** Hairs of the cut. */
  readonly strands: IHumanHairStrands;

  /** Where the cut does not fit the head it grows on. */
  readonly findings: readonly IHumanAppearanceFinding[];

  /** Light that the cut leaves for itself and for the skin under it. */
  readonly shade: IHumanHairShade;

  /**
   * Make what draws the cut, in figure metres and without another surface query.
   *
   * @param blend Pigmented strands of a mixture, null for a single colour.
   */
  readonly create: (blend?: IHumanHairBlend | null) => IHumanHairCover;
}
