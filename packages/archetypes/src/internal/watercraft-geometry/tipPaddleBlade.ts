import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * The blade-tip face, with +Y pointing away from the shaft.
 */
export function tipPaddleBlade<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  id: Id,
  x: number,
  direction: number,
  width: number,
): void {
  builder.affordance({
    id,
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, 0, 0),
      AutoMovieEngineVector3.create(direction, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    depth: 0.009,
    width: 0.66 * width,
  });
}
