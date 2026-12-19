import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { BAR_BANDS } from "./BAR_BANDS";
import { BAR_UNITS } from "./BAR_UNITS";
import { BAR_WALLS } from "./BAR_WALLS";
import type { IBarChoices } from "./IBarChoices";
import { declareBar } from "./declareBar";

/** Draw and compile a high bar, a grab bar or a level rail. */
export function createBarArchetype(
  params: AutoMovieArchetypeBar.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBar.Affordance,
  AutoMovieArchetypeBar.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeBar.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBar.Dimension> => ({
    bands: BAR_BANDS[kind],
    choices: {
      wall: {
        value: params.wall,
        options: Object.fromEntries(
          Object.entries(BAR_WALLS[kind] ?? {}).map(([wall, figures]) => [
            wall,
            { figures },
          ]),
        ),
      },
    },
  });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBar.Dimension,
    IBarChoices
  >({
    family: "bar",
    units: BAR_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          high: option("high"),
          grab: option("grab"),
          rail: option("rail"),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBar(dimensions.value, params.id));
}
