import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { WINDOW_BANDS } from "./WINDOW_BANDS";
import { WINDOW_HANDLE_RADIUS } from "./WINDOW_HANDLE_RADIUS";
import { WINDOW_SASH } from "./WINDOW_SASH";
import { WINDOW_UNITS } from "./WINDOW_UNITS";
import { declareWindow } from "./declareWindow";

/** Declare a casement, hung or sliding window above its wall. */
export function createWindowArchetype(
  params: AutoMovieArchetypeWindow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindow.Affordance,
  AutoMovieArchetypeWindow.Dimension
> {
  const {
    width,
    height,
    sillHeight,
    handleHeight,
    swing,
    travel,
    mass,
    fractureEnergy,
  } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeWindow.Dimension> = {
    family: "window",
    units: WINDOW_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      width,
      height,
      sillHeight,
      handleHeight,
      swing,
      travel,
      mass,
      fractureEnergy,
    },
    limits: {
      width: {
        required: true,
        minimum: 2 * WINDOW_SASH.rail,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening width must exceed both sash stiles",
      },
      height: {
        required: true,
        minimum: 2 * WINDOW_SASH.rail,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening height must exceed both sash rails",
      },
      sillHeight: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Positive authored sill height above the floor",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored window mass",
      },
      fractureEnergy: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "J",
        source: "a pane breaks only under a positive impact energy",
      },
    },
    // A hung sash carries its handle on its bottom rail instead.
    constraints:
      params.kind === "hung"
        ? []
        : [
            // @todo The compiler cannot refuse sizes at which declared parts meet.
            // A relation that keeps a part inside another replaces these sums.
            {
              terms: { handleHeight: 1, sillHeight: -1 },
              minimum: WINDOW_HANDLE_RADIUS,
              reason: "The handle stands above the sill.",
            },
            {
              terms: { handleHeight: 1, sillHeight: -1, height: -1 },
              maximum: -WINDOW_HANDLE_RADIUS,
              reason: "The handle stands below the sash's top.",
            },
          ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          casement: {
            bands: WINDOW_BANDS.casement,
            limits: {
              swing: {
                required: true,
                minimum: 0,
                maximum: 180,
                open: "minimum",
                unit: "degrees",
                source: "Positive outward casement swing angle",
              },
            },
          },
          hung: {
            bands: WINDOW_BANDS.hung,
            limits: {
              travel: {
                required: true,
                minimum: 0,
                maximum: "height",
                open: "minimum",
                unit: "m",
                source: "Positive hung sash travel within the opening height",
              },
            },
          },
          sliding: {
            bands: WINDOW_BANDS.sliding,
            limits: {
              travel: {
                required: true,
                minimum: 0,
                maximum: "width",
                open: "minimum",
                unit: "m",
                source: "Positive sliding sash travel within the opening width",
              },
            },
          },
        },
      },
    },
  };
  return declareWindow(params, draw);
}
