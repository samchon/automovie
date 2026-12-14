import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IResidentTriangle } from "./IResidentTriangle";

/** An outward box around one resident subtree and its ordered leaves. */
export type IPreparedSeparationNode = {
  corners: readonly [IAutoMovieVector3, IAutoMovieVector3];
} & (
  | { type: "leaf"; triangles: readonly IResidentTriangle[] }
  | {
      type: "branch";
      left: IPreparedSeparationNode;
      right: IPreparedSeparationNode;
    }
);
