import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairStrands } from "./IHumanHairStrands";

/** One rest-space cut. The caller owns the meshes and their head transform. */
export interface IHumanScalpHair {
  /** Source shape and hairline identity for bind checks at placement. */
  readonly generation: object;

  /**
   * Number of sampled roots.
   *
   * @type uint32
   * @minimum 1
   */
  readonly guides: number;

  /** Guides of the cut, one card each. */
  readonly strands: IHumanHairStrands;

  /**
   * Emit independent cutout cards in figure metres without another surface
   * query. Reject a replaced source generation.
   */
  readonly create: () => IAutoMovieMesh;
}
