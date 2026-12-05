import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { StationeryDrawAffordance } from "./StationeryDrawAffordance";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { IStationeryDrawParams } from "./IStationeryDrawParams";
import type { IStationeryDrawPrepareResult } from "./IStationeryDrawPrepareResult";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import type { StationeryDrawModel } from "./StationeryDrawModel";
import { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";
import type { StationeryDrawFigures } from "./StationeryDrawFigures";

/**
 * Read the model's applicable band values and catalogue figures.
 *
 * @param kind Saved selector whose measurement record applies.
 * @param params Optional ID and fixed dimensions or clipboard model.
 * @param seed Numeric seed or undefined for the original defaults.
 * @returns The selected dimensions and a builder using their provenance.
 * @throws {AutoMovieArchetypeRefusal} If a setting or model is inadmissible.
 */
export function prepareStationeryDraw<Id extends StationeryDrawAffordance>(
  kind: StationeryDrawKind,
  params: Omit<IStationeryDrawParams, "kind">,
  seed?: number,
): IStationeryDrawPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<StationeryDrawDimension> =
    new AutoMovieArchetypeDrawSession<StationeryDrawDimension>(
      "stationery",
      STATIONERY_DRAW_UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<StationeryDrawDimension, number>> = draw.dimensions(
    STATIONERY_DRAW_BANDS[kind],
    STATIONERY_DRAW_BANDS,
  );
  // A clipboard is one of Esselte's two models whole.
  const model: IPrepareModel = draw.model<StationeryDrawModel>(
    "model",
    params.model,
    STATIONERY_DRAW_MODELS[kind],
  );
  const d: Partial<Record<StationeryDrawDimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<Id, StationeryDrawDimension> =
    new AutoMovieArchetypeBuilder({
      material: kind === "paper" || kind === "map" ? "paper" : "composite",
      acoustic: kind === "paper" || kind === "map" ? "soft" : "plastic",
      id: params.id,
      name: NAMES[kind],
      draw,
    });
  return { builder, d };
}

interface IPrepareModel {
  name: StationeryDrawModel | undefined;
  figures: StationeryDrawFigures;
}

/**
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<StationeryDrawKind, string>> = {
  book: "book",
  paper: "sheet of paper",
  pen: "pen",
  clipboard: "clipboard",
  map: "folded map",
};
