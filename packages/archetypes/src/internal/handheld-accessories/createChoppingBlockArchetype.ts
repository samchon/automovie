import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeChoppingBlock } from "../../props/AutoMovieArchetypeChoppingBlock";

/** A chopping block: a sawn round standing on its end, on which logs are split. */
export function createChoppingBlockArchetype(
  params: AutoMovieArchetypeChoppingBlock.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeChoppingBlock.Affordance,
  AutoMovieArchetypeChoppingBlock.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChoppingBlock.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "choppingBlock",
      AutoMovieArchetypeChoppingBlock.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeChoppingBlock.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeChoppingBlock.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeChoppingBlock.Affordance,
    AutoMovieArchetypeChoppingBlock.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "a chopping block",
    material: "wood",
    draw,
  });
  builder.rod(
    "round",
    d.radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, d.height, 0),
    {
      color: "#8a6a45",
    },
  );
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: 2 * d.radius,
    depth: 2 * d.radius,
  });
  return builder.build(d.mass);
}
