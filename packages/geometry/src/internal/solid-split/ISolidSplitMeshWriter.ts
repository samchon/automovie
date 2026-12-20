import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISolidSplitVertex } from "./ISolidSplitVertex";

export interface ISolidSplitMeshWriter {
  mesh: IAutoMovieMesh;
  triangle(
    a: ISolidSplitVertex,
    b: ISolidSplitVertex,
    c: ISolidSplitVertex,
  ): void;
}
