import type { IAutoMovieModelDraw } from "@automovie/interface";

import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawModel } from "./StationeryDrawModel";

/** Keep the Esselte rows whole. Only the map has a measured sampling band. */
export function drawStationery(
  kind: StationeryDrawKind,
  fixed: Readonly<Partial<Record<StationeryDrawDimension, number>>>,
  seed: number | undefined,
  model?: StationeryDrawModel,
): IAutoMovieModelDraw<StationeryDrawDimension> {
  const thickness = { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Closed thickness or barrel diameter." } as const;
  const mass = { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Mass of the specimen." } as const;
  const width = { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured panel width." } as const;
  const length = { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured length." } as const;
  return {
    family: "stationery",
    units: STATIONERY_DRAW_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          book: { limits: {
            width, length, thickness, mass,
            leaf: { ...thickness, maximum: "thickness", open: "both", source: "One leaf inside the closed book." },
          } },
          paper: { limits: {
            width, thickness, mass,
            length: { ...length, minimum: 0.02, source: "The pinch lies 20 mm inside the near edge." },
          } },
          pen: { limits: {
            thickness, mass,
            length: { ...length, minimum: 0.06, source: "The grip sits 30 mm behind the tip on the front half." },
          } },
          clipboard: { choices: { model: {
            value: model,
            options: {
              "56055": { figures: STATIONERY_DRAW_MODELS.clipboard!["56055"] },
              "604037": { figures: STATIONERY_DRAW_MODELS.clipboard!["604037"] },
            },
          } } },
          map: { bands: STATIONERY_DRAW_BANDS.map, limits: { thickness, mass } },
        },
      },
    },
  };
}
