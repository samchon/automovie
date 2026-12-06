import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeWall } from "../../architecture/AutoMovieArchetypeWall";
import { WALL_BANDS } from "./WALL_BANDS";
import { WALL_UNITS } from "./WALL_UNITS";

/**
 * A piece of wall: a full-height wall to lean on, or a low wall to sit on,
 * vault or mantle.
 */
export function createWallArchetype(
  params: AutoMovieArchetypeWall.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWall.Affordance,
  AutoMovieArchetypeWall.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeWall.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeWall.Dimension>(
      "wall",
      WALL_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeWall.Kind = params.kind;
  const d: Record<AutoMovieArchetypeWall.Dimension, number> = draw.dimensions(
    WALL_BANDS[kind],
    WALL_BANDS,
  );
  const {
    height,
    length,
    thickness,
  }: Record<AutoMovieArchetypeWall.Dimension, number> = d;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeWall.Affordance,
    AutoMovieArchetypeWall.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "concrete",
    id: params.id,
    name: kind === "full" ? "wall" : "low wall",
    draw,
  });
  builder.box(
    "wall",
    AutoMovieEngineVector3.create(length, height, thickness),
    AutoMovieEngineVector3.create(0, height / 2, 0),
    { color: "#d8d2c4" },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height / 2, thickness / 2),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: length,
    depth: height,
  });
  builder.affordance({
    id: "top",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, thickness / 2),
    ),
    extent: null,
    length,
  });
  if (kind === "low")
    builder.affordance({
      id: "seat",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, thickness / 2),
      ),
      extent: null,
      width: length,
      depth: thickness,
    });
  return builder.build(d.mass);
}
