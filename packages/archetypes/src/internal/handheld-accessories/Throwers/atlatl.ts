import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * Lay an atlatl: a flat shaft from its butt to its spur end, the handle at
 * the butt and the spur near the far end.
 * Parameter builder: The tool under construction.
 * Parameter d: The tool's dimensions.
 */
export function atlatl(builder: Builder, d: Drawn): void {
  const length: number = d.length!;
  const grip: number = d.gripSetback!;
  builder.box(
    "shaft",
    AutoMovieEngineVector3.create(d.width!, length, ESTIMATES.thickness),
    AutoMovieEngineVector3.create(0, length / 2, 0),
    { color: "#8a6a45" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, grip / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: ESTIMATES.thickness,
    length: grip,
  });
  builder.affordance({
    id: "spur",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        length - d.spurSetback!,
        ESTIMATES.thickness / 2,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
