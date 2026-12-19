import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { IWindowChoices } from "./IWindowChoices";
import { WINDOW_BANDS } from "./WINDOW_BANDS";
import { WINDOW_UNITS } from "./WINDOW_UNITS";
import { declareWindow } from "./declareWindow";

/** Draw and compile a casement, hung or sliding window above its wall. */
export function createWindowArchetype(
  params: AutoMovieArchetypeWindow.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWindow.Affordance,
  AutoMovieArchetypeWindow.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeWindow.Dimension,
    IWindowChoices
  >({
    family: "window",
    units: WINDOW_UNITS,
    seed,
    fixed: params,
    limits: {
      fractureEnergy: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "J",
        source: "a pane breaks only under a positive impact energy",
      },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          casement: { bands: WINDOW_BANDS.casement },
          hung: { bands: WINDOW_BANDS.hung },
          sliding: { bands: WINDOW_BANDS.sliding },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareWindow(dimensions.value, params.id));
}
