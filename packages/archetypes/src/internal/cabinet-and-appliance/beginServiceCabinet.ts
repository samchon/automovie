import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { fixtureDrawMachine } from "../mounted-fixtures/fixtureDrawMachine";

import type { IServiceCabinetCabinet } from "./IServiceCabinetCabinet";
import { SERVICE_CABINET_MODELS } from "./SERVICE_CABINET_MODELS";
import { SERVICE_CABINET_BANDS } from "./SERVICE_CABINET_BANDS";

/**
 * Draw the measurements and place the cabinet on the floor.
 *
 * @param kind The fixed profile and model table to draw.
 * @param name Display name before the optional model name.
 * @param color The cabinet finish.
 * @param params The scene identifier, possibly a model choice, and fixed
 *   dimensions.
 * @param seed The seed for the unresolved draws.
 * @returns The cabinet's builder, mass and external dimensions.
 * @throws {AutoMovieArchetypeRefusal} When a model or dimension does not fit
 *   the given profile.
 */
export function beginServiceCabinet<Id extends string>(
  kind: AutoMovieArchetypeMachine.Kind,
  name: string,
  color: string,
  params: Omit<AutoMovieArchetypeMachine.IParams, "kind">,
  seed?: number,
): IServiceCabinetCabinet<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMachine.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "machine",
      fixtureDrawMachine,
      seed,
      params,
    );
  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeMachine.Model,
    AutoMovieArchetypeMachine.Dimension
  > = draw.model("model", params.model, SERVICE_CABINET_MODELS[kind]);
  const d: Partial<Record<AutoMovieArchetypeMachine.Dimension, number>> = {
    ...draw.dimensions(SERVICE_CABINET_BANDS[kind], SERVICE_CABINET_BANDS),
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
