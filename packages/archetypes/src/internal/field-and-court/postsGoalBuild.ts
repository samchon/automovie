import "@automovie/engine";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";

/**
 * Declare both post contacts at the drawn height and original lateral
 * positions.
 * Parameter builder: The goal or net builder that receives both bar contacts.
 * Parameter x: The lateral distance to each post centre, in metres.
 * Parameter height: The graspable height of each post measured from the floor, in
 * metres.
 * Parameter aperture: The post section in metres for a square bar. Omit it for a
 * round post.
 */
export function postsGoalBuild(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGoal.Affordance,
    AutoMovieArchetypeGoal.Dimension
  >,
  x: number,
  height: number,
  aperture?: number,
): void {
  for (const [id, sign] of [
    ["leftPost", 1],
    ["rightPost", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "bar",
      symmetry: aperture === undefined ? "round" : "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(sign * x, height / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      ...(aperture === undefined ? {} : { aperture }),
      length: height,
    });
}
