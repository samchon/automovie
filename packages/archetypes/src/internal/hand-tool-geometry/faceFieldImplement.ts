import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";

/**
 * Registers a field implement's working end at the origin, facing down out of
 * the tool.
 *
 * @param builder The long tool's builder.
 * @param direction Whether the end pushes along its normal or along the
 *   implement.
 */
export function faceFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  direction: "normal" | "along",
): void {
  builder.affordance({
    id: "face",
    kind: "surface",
    direction,
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
