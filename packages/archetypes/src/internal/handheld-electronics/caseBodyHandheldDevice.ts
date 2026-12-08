import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";

/**
 * Add a rectangular `body` resting on its lower Y face.
 *
 * @param builder The prepared device builder.
 * @param width Case width along X in metres.
 * @param height Upright height along Y in metres.
 * @param depth Thickness along Z in metres.
 */
export function caseBodyHandheldDevice<Id extends string>(
  builder: AutoMovieArchetypeBuilder<Id, HandheldDeviceDimension>,
  width: number,
  height: number,
  depth: number,
): void {
  builder.box(
    "body",
    AutoMovieEngineVector3.create(width, height, depth),
    AutoMovieEngineVector3.create(0, height / 2, 0),
    {
      color: "#2c2f33",
    },
  );
}
