import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypePlyoBox } from "../../gym/AutoMovieArchetypePlyoBox";

import { PLYO_BOX_BANDS } from "./PLYO_BOX_BANDS";

import { PLYO_BOX_UNITS } from "./PLYO_BOX_UNITS";

/** A plyometric box: a closed wooden box stepped or jumped onto. */
export function createPlyoBoxArchetype(
  params: AutoMovieArchetypePlyoBox.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePlyoBox.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypePlyoBox.Dimension>(
      "plyoBox",
      PLYO_BOX_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypePlyoBox.Kind = params.kind ?? "wood";
  const d: Record<AutoMovieArchetypePlyoBox.Dimension, number> = draw.dimensions(
    PLYO_BOX_BANDS[kind],
    PLYO_BOX_BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePlyoBox.Affordance,
    AutoMovieArchetypePlyoBox.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "plyometric box",
    draw,
  });
  builder.box(
    "box",
    AutoMovieEngineVector3.create(d.width, d.height, d.depth),
    AutoMovieEngineVector3.create(0, d.height / 2, 0),
    { color: "#c9a36b" },
  );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.depth,
  });
  return builder.build(d.mass, { rests: "wood" });
}
