import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IFixtureDrawContactWriter } from "./IFixtureDrawContactWriter";

import type { ObstacleDrawLedgeContact } from "./ObstacleDrawLedgeContact";

/**
 * Put a standing surface and a ledge on the top rectangle.
 * Parameter builder: The builder holding the obstacle's parts.
 * Parameter height: The top above the floor, metres.
 * Parameter length: The top measured along X, metres.
 * Parameter depth: The top measured along Z, metres.
 * Parameter centre: The middle of the top along Z, metres.
 */
export function ledgeObstacleDraw(
  builder: IFixtureDrawContactWriter<ObstacleDrawLedgeContact>,
  height: number,
  length: number,
  depth: number,
  centre: number,
): void {
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, centre),
    ),
    extent: null,
    width: length,
    depth,
  });
  builder.affordance({
    id: "edge",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height, centre + depth / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length,
  });
}
