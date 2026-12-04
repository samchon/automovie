import "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeGoal } from "../../../sport/AutoMovieArchetypeGoal";
import { GoalBuildData } from "../GoalBuildData";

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
export function posts(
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
        GoalBuildData.v(sign * x, height / 2, 0),
        GoalBuildData.v(0, 0, 1),
        GoalBuildData.v(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      ...(aperture === undefined ? {} : { aperture }),
      length: height,
    });
}
