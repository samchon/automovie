import type { IAutoMoviePropSupportFace } from "@automovie/interface";

/**
 * The upward and downward faces of one staged model, each in face order.
 */
export interface IModelRestFaces {
  /**
   * Faces a piece can rest on: their outward normals point up.
   */
  upward: IAutoMoviePropSupportFace[];

  /**
   * Faces a piece can hang from: their outward normals point down.
   */
  downward: IAutoMoviePropSupportFace[];
}
