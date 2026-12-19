import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";
import { declareSwitch } from "./declareSwitch";

/** Draw and compile a rocker light switch or a round call button. */
export function createSwitchArchetype(
  params: AutoMovieArchetypeSwitch.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSwitch.Affordance,
  AutoMovieArchetypeSwitch.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSwitch.Dimension,
    { kind: AutoMovieArchetypeSwitch.Kind }
  >({
    family: "switch",
    units: SWITCH_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          rocker: { bands: SWITCH_BANDS.rocker },
          button: { bands: SWITCH_BANDS.button },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSwitch(dimensions.value, params.id));
}
