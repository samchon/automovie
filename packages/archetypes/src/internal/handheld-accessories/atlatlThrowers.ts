import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AtlatlThrowersDrawn } from "./AtlatlThrowersDrawn";
import { THROWERS_ESTIMATES } from "./THROWERS_ESTIMATES";
import type { ThrowersBuilder } from "./ThrowersBuilder";

/**
 * Lay an atlatl: a flat shaft from its butt to its spur end, the handle at
 * the butt and the spur near the far end.
 *
 * @param builder The tool under construction.
 * @param d The atlatl's drawn dimensions.
 */
export function atlatlThrowers(builder: ThrowersBuilder, d: AtlatlThrowersDrawn): void {
  const length: number = d.length;
  const grip: number = d.gripSetback;
  builder.box(
    "shaft",
    AutoMovieEngineVector3.create(d.width, length, THROWERS_ESTIMATES.thickness),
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
    aperture: THROWERS_ESTIMATES.thickness,
    length: grip,
  });
  builder.affordance({
    id: "spur",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        length - d.spurSetback,
        THROWERS_ESTIMATES.thickness / 2,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
