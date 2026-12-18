import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeLungeWhip } from "../../models/animals/equine/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareLungeWhip } from "./declareLungeWhip";

/** Compile a lunge whip. */
export function createLungeWhipArchetype(
  params: AutoMovieArchetypeLungeWhip.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLungeWhip.Affordance,
  never
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "lungeWhip",
    units: {},
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLungeWhip(dimensions.value, params.id),
  );
}
