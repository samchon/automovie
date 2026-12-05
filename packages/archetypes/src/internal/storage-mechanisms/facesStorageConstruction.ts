import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";

/**
 * The `push` face on the `+X` side, where a cabinet is pushed when it is
 * moved, and its `top`.
 * Parameter builder: The builder to fill.
 * Parameter width: The cabinet along `X`, metres.
 * Parameter height: Along `Y`, metres.
 * Parameter depth: Along `Z`, metres.
 */
export function facesStorageConstruction(
  builder: StorageConstructionBuilder,
  width: number,
  height: number,
  depth: number,
): void {
  builder.affordance({
    id: "push",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(width / 2, height / 2, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    width: depth,
    depth: height,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    width,
    depth,
  });
}
