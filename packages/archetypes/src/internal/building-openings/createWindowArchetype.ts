import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { WINDOW_BANDS } from "./WINDOW_BANDS";
import { WINDOW_BUILD } from "./WINDOW_BUILD";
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
  const build: AutoMovieArchetypeWindow.IBuild = {
    ...WINDOW_BUILD,
    ...params.build,
  };
  const { rail, handle } = build;
  // Two sashes that share the opening have three rails across it.
  const rails = (shared: AutoMovieArchetypeWindow.Kind): number =>
    (params.kind === shared ? 3 : 2) * rail;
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
        minimum: rails("sliding"),
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening width must exceed the sashes' stiles",
      },
      height: {
        required: true,
        minimum: rails("hung"),
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening height must exceed the sashes' rails",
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
    // @todo The compiler cannot refuse sizes at which declared parts meet. A
    // relation that keeps a part inside another, at rest and over its travel,
    // replaces these sums.
    constraints: [
      // A hung sash carries its handle on its bottom rail instead.
      ...(params.kind === "hung"
        ? []
        : [
            {
              terms: { handleHeight: 1, sillHeight: -1 },
              minimum: handle.radius,
              reason: "The handle stands above the sill.",
            },
            {
              terms: { handleHeight: 1, sillHeight: -1, height: -1 },
              maximum: -handle.radius,
              reason: "The handle stands below the sash's top.",
            },
          ]),
      ...(params.kind === "casement"
        ? []
        : [
            {
              terms: {
                travel: 1,
                [params.kind === "hung" ? "height" : "width"]: -0.5,
              },
              maximum: -rail / 2,
              reason: "The sash stops inside its frame over the fixed one.",
            },
          ]),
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
  return declareWindow(params, draw, build);
}
