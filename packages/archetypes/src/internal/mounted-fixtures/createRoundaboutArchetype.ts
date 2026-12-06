import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeRoundabout } from "../../architecture/AutoMovieArchetypeRoundabout";
import { ROUNDABOUT_BANDS } from "./ROUNDABOUT_BANDS";
import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";

/**
 * A playground roundabout's base: the spindle the disc turns on, whose axis is
 * `+y` through the origin, with the ground at `y = 0`.
 */
export function createRoundaboutArchetype(
  params: AutoMovieArchetypeRoundabout.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRoundabout.Affordance,
  AutoMovieArchetypeRoundabout.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeRoundabout.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "roundabout",
      ROUNDABOUT_UNITS,
      seed,
      params,
    );
  const {
    radius,
    height,
    mass,
  }: Record<AutoMovieArchetypeRoundabout.Dimension, number> = draw.dimensions(
    ROUNDABOUT_BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeRoundabout.Affordance,
    AutoMovieArchetypeRoundabout.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "roundabout",
    material: "steel",
    draw,
  });
  builder.rod(
    "spindle",
    0.06,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, height - 0.03, 0),
    { color: "#555555" },
  );
  builder.affordance({
    id: "ground",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: 2 * radius + 2,
    depth: 2 * radius + 2,
  });
  return builder.build(mass);
}
