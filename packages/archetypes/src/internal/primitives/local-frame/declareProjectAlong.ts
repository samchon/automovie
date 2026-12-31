import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Place a frame at a share of centreline length along a strut, path or tube. */
export function declareProjectAlong(
  fraction: IAutoMoviePartLeaf.IAlong["fraction"],
  axis?: IAutoMoviePartLeaf.IAlong["axis"],
): IAutoMoviePartLeaf.IAlong {
  return { type: "along", fraction, ...(axis !== undefined ? { axis } : {}) };
}
