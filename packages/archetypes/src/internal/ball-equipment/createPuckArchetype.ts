import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypePuck } from "../../sport/ball/AutoMovieArchetypePuck";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { contactsBallBuild } from "./contactsBallBuild";
import { drawBallBuild } from "./drawBallBuild";

/** An ice hockey puck with a radial playing rim and upper surface. */
export function createPuckArchetype(
  params: AutoMovieArchetypePuck.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension
> {
  const prepared = drawBallBuild<AutoMovieArchetypePuck.Affordance>(
    "puck",
    params,
    seed,
    "rubber",
  );
  if (!prepared.success) return prepared;
  const { builder, d } = prepared.value;
  const diameter: number = d.diameter!;

  const high: number = d.length!;
  const radius: number = diameter / 2;
  builder.rod(
    "ball",
    radius,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, high, 0),
    { color: BALL_BUILD_COLORS.puck },
  );
  contactsBallBuild(builder, diameter, high);
  builder.affordance({
    id: "rim",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, high / 2, radius),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    width: diameter,
    depth: high,
  });
  // A puck slides flat on the ice: its ground resistance is its sliding
  // friction on ice, about 0.05 (A. Hache, The Physics of Hockey, 2002).
  return {
    success: true,
    value: builder.build(d.mass!, { outcome: { rolling: 0.05 } }),
  };
}
