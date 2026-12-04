import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Kind } from "./Kind";
import type { IParams } from "./IParams";
import type { IDrawResult } from "./IDrawResult";
import type { Dimension } from "./Dimension";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";
import type { Model } from "./Model";
import { MODELS } from "./MODELS";
import type { DrawContact } from "./DrawContact";
import { PITCH } from "./PITCH";
import { MARGIN } from "./MARGIN";
import type { Figures } from "./Figures";

/**
 * Draws the original dimensions in metres and builds the base and key
 * contacts.
 */
export function draw<Id extends string>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed: number | undefined,
): IDrawResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "keyboard",
      UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
    BANDS[kind],
  );
  // Each kind is one of Apple's read models whole.
  const model: IDrawModel = draw.model<Model>(
    "model",
    params.model,
    MODELS[kind],
  );
  const read: Partial<Record<Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const d: Record<Dimension, number> = {
    width: read.width!,
    depth: read.depth!,
    height: read.height!,
    mass: read.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<DrawContact | Id, Dimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: kind,
      draw,
    });
  builder.box(
    "base",
    AutoMovieEngineVector3.create(d.width, d.height, d.depth),
    AutoMovieEngineVector3.create(0, d.height / 2, 0),
    {
      color: kind === "laptop" ? "#8a8d91" : "#2c2f33",
    },
  );
  // The key field: five rows deep from a margin at the front, as wide as
  // the base less a margin each side.
  const rows: number = 5 * PITCH;
  const front: number = d.depth / 2 - MARGIN;
  builder.affordance({
    id: "keys",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, front - rows / 2),
    ),
    extent: null,
    width: d.width - 2 * MARGIN,
    depth: rows,
  });
  builder.affordance({
    id: "homeRow",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, front - 2.5 * PITCH),
    ),
    extent: null,
    width: 10 * PITCH,
    depth: PITCH,
  });
  return { builder, d };
}

interface IDrawModel {
  name: Model | undefined;
  figures: Figures;
}
