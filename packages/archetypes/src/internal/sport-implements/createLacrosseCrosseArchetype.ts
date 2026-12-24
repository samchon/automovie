import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { declareLacrosseCrosse } from "./declareLacrosseCrosse";
import { drawStick } from "./drawStick";

/** Declare a lacrosse crosse. */
export function createLacrosseCrosseArchetype(
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLacrosseCrosse.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  return declareLacrosseCrosse(drawStick("lacrosse", params, seed), params);
}
