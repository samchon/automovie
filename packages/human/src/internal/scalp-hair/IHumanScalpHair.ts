import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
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

  /** Hairs of the cut, one ribbon each. */
  readonly strands: IHumanHairStrands;

  /** Light that the cut leaves for itself and for the skin under it. */
  readonly shade: IHumanHairShade;

  /**
   * Emit an independent mesh of the ribbons in figure metres without another
   * surface query.
   *
   * @param blend Pigmented strands of a mixture, null for a single colour.
   */
  readonly create: (blend?: IHumanHairBlend | null) => IAutoMovieMesh;
}
