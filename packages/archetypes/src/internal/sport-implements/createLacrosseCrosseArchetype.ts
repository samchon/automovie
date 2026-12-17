import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLacrosseCrosse } from "../../sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { declareLacrosseCrosse } from "./declareLacrosseCrosse";

/** Draw and compile a lacrosse crosse. */
export function createLacrosseCrosseArchetype(
  params: AutoMovieArchetypeLacrosseCrosse.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLacrosseCrosse.Affordance,
  AutoMovieArchetypeLacrosseCrosse.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    fixed: params,
    bands: STICK_BUILD_BANDS.lacrosse,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLacrosseCrosse(dimensions.value, params.id),
  );
}
