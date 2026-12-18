import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawFigures } from "./StationeryDrawFigures";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawModel } from "./StationeryDrawModel";

/**
 * The dimensions of a piece of stationery. A clipboard is one of Esselte's two
 * models whole.
 */
export function drawStationery(
  kind: StationeryDrawKind,
  params: Readonly<Partial<Record<StationeryDrawDimension, number>>> & {
    readonly model?: StationeryDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<
  StationeryDrawDimension,
  { kind: StationeryDrawKind; model?: StationeryDrawModel }
> {
  const option = (
    name: StationeryDrawKind,
  ): IAutoMovieModelOption<StationeryDrawDimension> => ({
    bands: STATIONERY_DRAW_BANDS[name],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<StationeryDrawFigures>(
            STATIONERY_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => [model, { figures }]),
        ),
      },
    },
  });
  return {
    family: "stationery",
    units: STATIONERY_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          book: option("book"),
          paper: option("paper"),
          pen: option("pen"),
          clipboard: option("clipboard"),
          map: option("map"),
        },
      },
    },
  };
}
