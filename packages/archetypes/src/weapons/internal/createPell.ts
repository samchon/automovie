import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypePell } from "../AutoMovieArchetypePell";
import { PellRecipe } from "./PellRecipe";

/*
 * A pell: the upright post a swordsman strikes in solo drill.
 *
 * The post stands on the ground at the origin. `target` is its `+Z` side, the
 * face a drill's cuts and thrusts are aimed at, as wide as the post and as
 * high; a site on it names a height, so a cut to the head and a cut to the leg
 * are two sites of one contact. `top` is the post's upper end.
 * Parameter params: Any dimension the author fixes.
 * Parameter seed: The seed that draws every dimension left free inside its band;
 * absent, each takes the middle of its band.
 * Returns: The pell.
 * For a fixed dimension outside its band.
 */
export function createPell(
  params: AutoMovieArchetypePell.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePell.Affordance,
  AutoMovieArchetypePell.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePell.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypePell.Dimension>(
      "pell",
      PellRecipe.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypePell.Dimension, number> = draw.dimensions(
    PellRecipe.BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePell.Affordance,
    AutoMovieArchetypePell.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "pell",
    draw,
  });
  builder.rod(
    "post",
    d.diameter / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, d.height, 0),
    {
      color: "#a9825a",
    },
  );
  builder.affordance({
    id: "target",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height / 2, d.diameter / 2),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: d.diameter,
    depth: d.height,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
