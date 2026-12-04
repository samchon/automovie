import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTray } from "../../../props/AutoMovieArchetypeTray";
import { TrayRecipe } from "../TrayRecipe";

import type { IDrawResult } from "./IDrawResult";
import type { IDrawModel } from "./IDrawModel";
import type { Builder } from "./Builder";

/**
 * Resolve a recorded carrier and build its common floor and walls.
 */
export function draw<Id extends AutoMovieArchetypeTray.Affordance>(
  kind: AutoMovieArchetypeTray.Kind,
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed?: number,
): IDrawResult<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTray.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTray.Dimension>(
      "tray",
      TrayRecipe.UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<AutoMovieArchetypeTray.Dimension, number>> =
    session.dimensions(TrayRecipe.BANDS[kind]);
  // A tray or a basket is one of IKEA's read models whole.
  const model: IDrawModel = session.model<AutoMovieArchetypeTray.Model>(
    "model",
    params.model,
    TrayRecipe.MODELS[kind],
  );
  const read: Partial<Record<AutoMovieArchetypeTray.Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const d: Record<AutoMovieArchetypeTray.Dimension, number> = {
    width: read.width!,
    depth: read.depth!,
    height: read.height!,
    mass: read.mass!,
  };
  const builder: Builder<Id | "inside"> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: kind,
    draw: session,
  });
  const color: string = kind === "tray" ? "#6b4a2f" : "#b08d57";
  const hx: number = d.width / 2;
  const hz: number = d.depth / 2;
  const up: number = (d.height + TrayRecipe.WALL) / 2;
  const tall: number = d.height - TrayRecipe.WALL;
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(d.width, TrayRecipe.WALL, d.depth),
    AutoMovieEngineVector3.create(0, TrayRecipe.WALL / 2, 0),
    { color },
  );
  for (const [id, size, at] of [
    [
      "wallFront",
      AutoMovieEngineVector3.create(d.width, tall, TrayRecipe.WALL),
      AutoMovieEngineVector3.create(0, up, hz - TrayRecipe.WALL / 2),
    ],
    [
      "wallBack",
      AutoMovieEngineVector3.create(d.width, tall, TrayRecipe.WALL),
      AutoMovieEngineVector3.create(0, up, -hz + TrayRecipe.WALL / 2),
    ],
    [
      "wallLeft",
      AutoMovieEngineVector3.create(
        TrayRecipe.WALL,
        tall,
        d.depth - 2 * TrayRecipe.WALL,
      ),
      AutoMovieEngineVector3.create(hx - TrayRecipe.WALL / 2, up, 0),
    ],
    [
      "wallRight",
      AutoMovieEngineVector3.create(
        TrayRecipe.WALL,
        tall,
        d.depth - 2 * TrayRecipe.WALL,
      ),
      AutoMovieEngineVector3.create(-hx + TrayRecipe.WALL / 2, up, 0),
    ],
  ] as const)
    builder.box(id, size, at, { color });
  builder.affordance({
    id: "inside",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, TrayRecipe.WALL, 0),
    ),
    extent: null,
    width: d.width - 2 * TrayRecipe.WALL,
    depth: d.depth - 2 * TrayRecipe.WALL,
  });
  return { builder, d };
}
