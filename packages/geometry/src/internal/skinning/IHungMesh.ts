import type { IAutoMovieMesh } from "@automovie/interface";

/** A mesh at rest with the weights by which it hangs on a skin. */
export interface IHungMesh extends IAutoMovieMesh {
  /**
   * The greatest distance in metres by which the joints fail to bring a vertex back to where the
   * mesh lay in the stance, because they press the skin nearly flat there. Absent where every
   * vertex comes back.
   */
  readonly short?: number;
}
