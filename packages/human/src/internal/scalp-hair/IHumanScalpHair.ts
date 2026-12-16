import type { IAutoMovieMesh } from "@automovie/interface";

/** One rest-space crop. The caller owns the meshes and their head transform. */
export interface IHumanScalpHair {
  /** Source shape and hairline identity for bind checks at placement. */
  readonly generation: object;

  /**
   * Number of sampled roots. The regular control includes its single pole.
   *
   * @type uint32
   * @minimum 1
   */
  readonly guides: number;

  /**
   * Emit an independent mesh in figure metres without another surface query.
   * Use opacity coverage only on cards. Direct triangles trace the same
   * silhouettes geometrically. Reject a replaced source generation.
   */
  readonly create: (representation: "cards" | "direct") => IAutoMovieMesh;
}
