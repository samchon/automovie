import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMachine } from "../../../architecture/AutoMovieArchetypeMachine";
import { machine } from "../../mounted-fixtures/FixtureDraw";

import type { ICabinet } from "./ICabinet";
import { MODELS } from "./MODELS";
import { BANDS } from "./BANDS";

/**
 * Draw the measurements and place the cabinet on the floor.
 * Parameter kind: The fixed profile and model table to draw.
 * Parameter name: Display name before the optional model name.
 * Parameter color: The cabinet finish.
 * Parameter params: The scene identifier, possibly a model choice, and fixed
 * dimensions.
 * Parameter seed: The seed for the unresolved draws.
 * Returns: The cabinet's builder, mass and external dimensions.
 * When a model or dimension does not fit
 * the given profile.
 */
export function begin<Id extends string>(
  kind: AutoMovieArchetypeMachine.Kind,
  name: string,
  color: string,
  params: Omit<AutoMovieArchetypeMachine.IParams, "kind">,
  seed?: number,
): ICabinet<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMachine.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "machine",
      machine,
      seed,
      params,
    );
  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeMachine.Model,
    AutoMovieArchetypeMachine.Dimension
  > = draw.model("model", params.model, MODELS[kind]);
  const d: Partial<Record<AutoMovieArchetypeMachine.Dimension, number>> = {
    ...draw.dimensions(BANDS[kind], BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeMachine.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: model.name === undefined ? name : `${name} ${model.name}`,
    draw,
  });
  const width: number = d.width!;
  const height: number = d.height!;
  const depth: number = d.depth!;
  builder.box(
    "cabinet",
    AutoMovieEngineVector3.create(width, height, depth),
    AutoMovieEngineVector3.create(0, height / 2, 0),
    {
      color,
      density: 0.4,
    },
  );
  return { builder, width, height, depth, mass: d.mass! };
}
