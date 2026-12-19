import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { SHOT_BANDS } from "./SHOT_BANDS";
import { SHOT_UNITS } from "./SHOT_UNITS";
import { declareShot } from "./declareShot";

/** Draw and compile a competition shot, the men's or the women's. */
export function createShotArchetype(
  params: AutoMovieArchetypeShot.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeShot.Dimension,
    { kind: AutoMovieArchetypeShot.Kind }
  >({
    family: "shot",
    units: SHOT_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: SHOT_BANDS.men },
          women: { bands: SHOT_BANDS.women },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareShot(dimensions.value, params.id));
}
