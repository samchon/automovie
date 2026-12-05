import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { contactsBallBuild } from "./contactsBallBuild";
import { drawBallBuild } from "./drawBallBuild";

import { AutoMovieArchetypePuck } from "../../sport/AutoMovieArchetypePuck";

/** An ice hockey puck with a radial playing rim and upper surface. */
export function createPuckArchetype(
  params: AutoMovieArchetypePuck.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<typeof drawBallBuild<AutoMovieArchetypePuck.Affordance>> =
    drawBallBuild("puck", params, seed, "rubber");
  const diameter: number = d.diameter!;

  const high: number = d.length!;
  const radius: number = diameter / 2;
  builder.rod(
    "ball",
    radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, high, 0),
    { color: BALL_BUILD_COLORS.puck },
  );
  contactsBallBuild(builder, diameter, high);
  builder.affordance({
    id: "rim",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, high / 2, radius),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: diameter,
    depth: high,
  });
  // A puck slides flat on the ice: its ground resistance is its sliding
  // friction on ice, about 0.05 (A. Hache, The Physics of Hockey, 2002).
  return builder.build(d.mass!, { outcome: { rolling: 0.05 } });
}
