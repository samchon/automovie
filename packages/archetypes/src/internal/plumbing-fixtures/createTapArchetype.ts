import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeTap } from "../../architecture/AutoMovieArchetypeTap";

/** A single-lever mixer tap of a sink or a basin. */
export function createTapArchetype(
  params: AutoMovieArchetypeTap.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTap.Affordance,
  AutoMovieArchetypeTap.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTap.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTap.Dimension>(
      "tap",
      AutoMovieArchetypeTap.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeTap.Dimension, number> = draw.dimensions(
    AutoMovieArchetypeTap.BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTap.Affordance,
    AutoMovieArchetypeTap.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "mixer tap",
    draw,
  });
  const r: number = d.diameter / 2;
  const at: number = d.outlet + AutoMovieArchetypeTap.SPOUT / 2;
  builder.rod(
    "body",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, d.height, 0),
    { color: "#c9ccd1" },
  );
  builder.rod(
    "spout",
    AutoMovieArchetypeTap.SPOUT / 2,
    AutoMovieEngineVector3.create(0, at, 0),
    AutoMovieEngineVector3.create(0, at, d.reach),
    {
      color: "#c9ccd1",
    },
  );
  builder.box(
    "lever",
    AutoMovieEngineVector3.create(0.015, 0.012, 0.09),
    AutoMovieEngineVector3.create(0, d.height + 0.006, -0.02),
    {
      color: "#b9bcc0",
    },
  );
  builder.affordance({
    id: "lever",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height + 0.012, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "precision",
    aperture: 0.015,
    travel: AutoMovieArchetypeTap.TURN,
    parts: ["lever"],
  });
  builder.affordance({
    id: "spout",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        at - AutoMovieArchetypeTap.SPOUT / 2,
        d.reach - AutoMovieArchetypeTap.SPOUT / 2,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
