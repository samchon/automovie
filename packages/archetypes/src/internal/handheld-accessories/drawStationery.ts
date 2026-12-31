import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { quotient } from "../authored-measures/quotient";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { STATIONERY_DRAW_BANDS } from "./STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawModel } from "./StationeryDrawModel";

/**
 * The dimensions of a stationery item. A clipboard is one of Esselte's two,
 * whole, or its author's own; a map has a published footprint, and everything
 * else is measured.
 */
export function drawStationery(
  kind: StationeryDrawKind,
  fixed: Readonly<Partial<Record<StationeryDrawDimension, number>>>,
  seed: number | undefined,
  model?: StationeryDrawModel | "specimen",
): IAutoMovieModelDraw<StationeryDrawDimension> {
  const thickness: Limit = authoredLimit(
    "m",
    "Closed thickness or barrel diameter.",
  );
  const mass: Limit = authoredLimit("kg", "Mass of the specimen.");
  const width: Limit = authoredLimit("m", "Measured panel width.");
  const length: Limit = authoredLimit("m", "Measured length.");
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
    clipKick: { ...length, source: "The clip's tail stands up for a thumb." },
    clipThickness: { ...thickness, source: "Sheet the clip is bent from." },
  } satisfies Partial<Record<StationeryDrawDimension, Limit>>;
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
          clipboard: {
            limits: clip,
            laws: { clipKick: scaled(quotient<never>(1, 3), quantity("clipTail")) },
            choices: {
              model: modelChoice<StationeryDrawDimension>(
                model,
                STATIONERY_DRAW_MODELS.clipboard,
                STATIONERY_DRAW_UNITS,
                { width, length, thickness, mass },
              ),
            },
          },
          map: {
            bands: STATIONERY_DRAW_BANDS.map,
            limits: { thickness, mass },
          },
        },
      },
    },
  };
}

type Limit = IAutoMovieModelLimit<StationeryDrawDimension>;
