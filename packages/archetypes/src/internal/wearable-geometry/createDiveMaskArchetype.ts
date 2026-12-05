import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeDiveMask } from "../../props/AutoMovieArchetypeDiveMask";

/** A diving mask over the eyes and nose. */
export function createDiveMaskArchetype(
  params: AutoMovieArchetypeDiveMask.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDiveMask.Affordance,
  AutoMovieArchetypeDiveMask.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDiveMask.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "diveMask",
      AutoMovieArchetypeDiveMask.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeDiveMask.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeDiveMask.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeDiveMask.Affordance,
    AutoMovieArchetypeDiveMask.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "a diving mask",
    material: "rubber",
    draw,
  });
  builder.box(
    "lens",
    AutoMovieEngineVector3.create(d.width, d.height, 0.03),
    AutoMovieEngineVector3.create(0, 0, 0),
    {
      color: "#9fd3e8",
    },
  );
  builder.box(
    "strap",
    AutoMovieEngineVector3.create(d.width + 0.04, 0.02, 0.01),
    AutoMovieEngineVector3.create(0, 0, -0.06),
    {
      color: "#1f2a36",
    },
  );
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, -0.02),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "nose",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, -d.height / 2, 0.01),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
