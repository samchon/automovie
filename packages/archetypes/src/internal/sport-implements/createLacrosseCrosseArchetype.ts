import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { declareLacrosseCrosse } from "./declareLacrosseCrosse";
import { drawStick } from "./drawStick";

/** Draw and compile a lacrosse crosse. */
export function createLacrosseCrosseArchetype(
  params: AutoMovieArchetypeLacrosseCrosse.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLacrosseCrosse.Affordance,
  AutoMovieArchetypeLacrosseCrosse.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStick("lacrosse", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLacrosseCrosse(dimensions.value, params.id),
  );
}
