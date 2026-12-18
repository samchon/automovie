import type { IAutoMovieMesh } from "@automovie/interface";

import type { IModelBladeStance } from "./IModelBladeStance";

/** The surface of a declared blade, ready to write at any stance. */
export interface IModelBlade {
  /** One-sided area of a blade of size 1, flat, square metres. */
  readonly area: number;

  /** Corners of one blade. */
  readonly vertices: number;

  /** Triangles of one blade. */
  readonly triangles: number;

  /** Append a blade to a mesh's arrays. */
  readonly write: (
    out: Pick<IAutoMovieMesh, "positions"> & {
      normals: number[];
      uvs: number[];
      indices: number[];
    },
    stance: IModelBladeStance,
  ) => void;
}
