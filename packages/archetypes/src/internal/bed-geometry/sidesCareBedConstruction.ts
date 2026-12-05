import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { CareBedConstructionBuilder } from "./CareBedConstructionBuilder";

/**
 * Lay the two long edges of a lying surface as seats facing out, as a plain bed
 * has them.
 * Parameter builder: The builder to fill.
 * Parameter width: The surface's width along `X`, metres.
 * Parameter length: Its length along `Z`, metres.
 * Parameter height: Its height, metres.
 */
export function sidesCareBedConstruction(
  builder: CareBedConstructionBuilder,
  width: number,
  length: number,
  height: number,
): void {
  for (const [id, sign] of [
    ["leftSide", 1],
    ["rightSide", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "seat",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create((sign * width) / 2, height, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, -sign),
      ),
      extent: null,
      width: length,
      depth: width / 2,
    });
}
