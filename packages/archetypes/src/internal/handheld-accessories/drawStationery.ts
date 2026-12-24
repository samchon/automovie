import type { IAutoMovieModelDraw } from "@automovie/interface";

import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawModel } from "./StationeryDrawModel";

/**
 * Keep the Esselte rows whole. Only the map has a published footprint, which an
 * author may state in its place.
 */
export function drawStationery(
  kind: StationeryDrawKind,
  fixed: Readonly<Partial<Record<StationeryDrawDimension, number>>>,
  seed: number | undefined,
  model?: StationeryDrawModel,
): IAutoMovieModelDraw<StationeryDrawDimension> {
  const thickness = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Closed thickness or barrel diameter.",
  } as const;
  const mass = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "kg",
    source: "Mass of the specimen.",
  } as const;
  const width = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured panel width.",
  } as const;
  const length = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured length.",
  } as const;
  const clip = {
    clipWidth: {
      ...width,
      maximum: "width",
      open: "both",
      source: "The clip is narrower than its board.",
    },
    clipLength: {
      ...length,
      maximum: "length",
      open: "both",
      source: "The clip's jaw lies on the board.",
    },
    clipRise: { ...length, source: "The clip's hinge stands above the board." },
    clipTail: {
      required: true,
      minimum: "clipRise",
      maximum: null,
      unit: "m",
      source: "The clip's tail reaches down to the board.",
    },
    clipThickness: { ...thickness, source: "Sheet the clip is bent from." },
  } as const;
  // An author's own board has no catalogue model.
  const own = kind === "clipboard" &&
    model === undefined &&
    fixed.width !== undefined;
  const map = statedOrPublished<StationeryDrawDimension>(
    STATIONERY_DRAW_BANDS.map,
    STATIONERY_DRAW_UNITS,
    fixed,
  );
  return {
    family: "stationery",
    units: STATIONERY_DRAW_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          book: {
            limits: {
              width,
              length,
              thickness,
              mass,
              leaf: {
                ...thickness,
                maximum: "thickness",
                open: "both",
                source: "One leaf inside the closed book.",
              },
              cover: { ...thickness, source: "A cover has a thickness." },
            },
          },
          paper: {
            limits: {
              width,
              thickness,
              mass,
              length: {
                ...length,
                minimum: "pinch",
                source: "The pinch lies inside the near edge.",
              },
              pinch: {
                ...length,
                source: "The pinch lies inside the near edge.",
              },
            },
          },
          pen: {
            limits: {
              thickness,
              mass,
              length,
              pinch: {
                ...length,
                maximum: "length",
                open: "both",
                source: "The grip sits on the barrel behind the tip.",
              },
              pointLength: {
                ...length,
                maximum: "pinch",
                source: "The point ends before the grip.",
              },
              tipDiameter: {
                ...thickness,
                maximum: "thickness",
                source: "The point narrows from the barrel.",
              },
              clickLength: {
                minimum: 0,
                maximum: "length",
                open: "both",
                unit: "m",
                source: "The released click button is shorter than the barrel.",
              },
              clickDiameter: {
                minimum: 0,
                maximum: "thickness",
                open: "both",
                unit: "m",
                source: "The click button slides inside the barrel.",
              },
              clickTravel: {
                minimum: 0,
                maximum: "clickLength",
                open: "minimum",
                unit: "m",
                source: "The click button sinks no further than its own length.",
              },
            },
          },
          clipboard: own
            ? { limits: { ...clip, width, length, thickness, mass } }
            : {
                limits: clip,
                choices: {
                  model: {
                    value: model,
                    options: {
                      "56055": {
                        figures: STATIONERY_DRAW_MODELS.clipboard!["56055"],
                      },
                      "604037": {
                        figures: STATIONERY_DRAW_MODELS.clipboard!["604037"],
                      },
                    },
                  },
                },
              },
          map: { bands: map.bands, limits: { ...map.limits, thickness, mass } },
        },
      },
    },
  };
}
