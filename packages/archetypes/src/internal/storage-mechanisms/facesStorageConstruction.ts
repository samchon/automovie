import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";

/**
 * The `push` face on the `+X` side, where a cabinet is pushed when it is
 * moved, and its `top`.
 *
 * @param builder The builder to fill.
 * @param width The cabinet along `X`, metres.
 * @param height Along `Y`, metres.
 * @param depth Along `Z`, metres.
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
      AutoMovieCoreVector3.create(width / 2, height / 2, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    width: depth,
    depth: height,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, height, 0),
    ),
    extent: null,
    width,
    depth,
  });
}
