import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeSeesaw } from "../../architecture/AutoMovieArchetypeSeesaw";
import { SEESAW_BANDS } from "./SEESAW_BANDS";
import { SEESAW_UNITS } from "./SEESAW_UNITS";

/**
 * A playground seesaw: a pivot post with a beam along `z` balanced on it, a
 * seat at each end and a handle inboard of each seat.
 */
export function createSeesawArchetype(
  params: AutoMovieArchetypeSeesaw.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSeesaw.Affordance,
  AutoMovieArchetypeSeesaw.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSeesaw.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "seesaw",
      SEESAW_UNITS,
      seed,
      params,
    );
  const {
    pivot,
    length,
    mass,
  }: Record<AutoMovieArchetypeSeesaw.Dimension, number> = draw.dimensions(
    SEESAW_BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSeesaw.Affordance,
    AutoMovieArchetypeSeesaw.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "seesaw",
    material: "steel",
    draw,
  });
  builder.box(
    "post",
    AutoMovieEngineVector3.create(0.2, pivot, 0.2),
    AutoMovieEngineVector3.create(0, pivot / 2, 0),
    { color: "#c1121f" },
  );
  builder.affordance({
    id: "ground",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: 1,
    depth: length,
  });
  return builder.build(mass);
}
