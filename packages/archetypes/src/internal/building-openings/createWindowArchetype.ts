import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { WINDOW_BANDS } from "./WINDOW_BANDS";
import { WINDOW_BUILD } from "./WINDOW_BUILD";
import { WINDOW_SASHES } from "./WINDOW_SASHES";
import { WINDOW_UNITS } from "./WINDOW_UNITS";
import { declareWindow } from "./declareWindow";
import { windowHandleConstraints } from "./windowHandleConstraints";
import { windowRailLaws } from "./windowRailLaws";

/** Declare a casement, hung or sliding window above its wall or in the hole of one. */
export function createWindowArchetype(
  params: AutoMovieArchetypeWindow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindow.Affordance,
  AutoMovieArchetypeWindow.DrawDimension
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
  // The handle's band is a height over the floor, which a window in a hole does not know.
  const walled: boolean = sillHeight !== undefined;
  const bands = (kind: AutoMovieArchetypeWindow.Kind) =>
    walled ? { bands: WINDOW_BANDS[kind] } : {};
  const shared = WINDOW_SASHES[params.kind];
  // A sash that rises carries its handle on its bottom rail.
  const onRail: boolean = shared === "height";
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeWindow.DrawDimension> = {
    family: "window",
    units: { ...WINDOW_UNITS, stilesWidth: "m", railsHeight: "m" },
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
        minimum: "stilesWidth",
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening width must exceed the sashes' stiles",
      },
      height: {
        required: true,
        minimum: "railsHeight",
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Opening height must exceed the sashes' rails",
      },
      sillHeight: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "A positive sill height above the floor",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "A positive window mass",
      },
      fractureEnergy: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "J",
        source: "a pane breaks only under a positive impact energy",
      },
    },
    laws: {
      ...windowRailLaws(shared, rail),
      ...(walled || onRail ? {} : { handleHeight: scaled(0.5, quantity("height")) }),
    },
    constraints: onRail ? [] : windowHandleConstraints(walled, handle.radius),
    choices: {
      kind: {
        value: params.kind,
        options: {
          casement: {
            ...bands("casement"),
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
            ...bands("hung"),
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
            ...bands("sliding"),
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
  return declareWindow(params, draw, build, shared);
}
