import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_BANDS } from "./MAGAZINE_BANDS";
import { MAGAZINE_UNITS } from "./MAGAZINE_UNITS";
import { declareMagazine } from "./declareMagazine";

/** Draw and compile a pistol's or a rifle's box magazine. */
export function createMagazineArchetype(
  params: AutoMovieArchetypeMagazine.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMagazine.Affordance,
  AutoMovieArchetypeMagazine.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "magazine",
    units: MAGAZINE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          pistol: { bands: MAGAZINE_BANDS.pistol },
          rifle: { bands: MAGAZINE_BANDS.rifle },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareMagazine(dimensions.value, params));
}
