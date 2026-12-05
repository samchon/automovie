import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { contactsBallBuild } from "./contactsBallBuild";
import { drawBallBuild } from "./drawBallBuild";

import { AutoMovieArchetypeOvalBall } from "../../sport/AutoMovieArchetypeOvalBall";

/** A rugby or American football with a longitudinal axis and centre grip. */
export function createOvalBallArchetype(
  params: AutoMovieArchetypeOvalBall.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const kind: AutoMovieArchetypeOvalBall.Kind =
    params.kind === undefined ? "rugby" : params.kind;

  const {
    builder,
    d,
  }: ReturnType<
    typeof drawBallBuild<AutoMovieArchetypeOvalBall.Affordance>
  > = drawBallBuild(kind, params, seed, "composite", "soft");
  const diameter: number = d.diameter!;

  const radius: number = diameter / 2;
  const half: number = d.length! / 2 - radius;
  builder.rod(
    "ball",
    radius,
    AutoMovieEngineVector3.create(-half, radius, 0),
    AutoMovieEngineVector3.create(half, radius, 0),
    { color: BALL_BUILD_COLORS[kind], round: true },
  );
  contactsBallBuild(builder, diameter, diameter);
  return builder.build(d.mass!);
}
