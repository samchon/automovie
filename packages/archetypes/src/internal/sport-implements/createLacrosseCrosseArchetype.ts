import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { withReference } from "../authored-measures/withReference";
import { LACROSSE_CROSSE_DRAW } from "./LACROSSE_CROSSE_DRAW";
import { LACROSSE_CROSSE_REFERENCE } from "./LACROSSE_CROSSE_REFERENCE";
import { declareLacrosseCrosse } from "./declareLacrosseCrosse";

/** Declare a lacrosse crosse. */
export function createLacrosseCrosseArchetype(
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLacrosseCrosse.Affordance, Dimension> {
  return declareLacrosseCrosse(
    withReference<Dimension>(
      {
        ...LACROSSE_CROSSE_DRAW,
        seed,
        fixed: { ...params, laces: params.laces ?? 12 },
        limits: {
          ...LACROSSE_CROSSE_DRAW.limits,
          laces: countLimit(3, "A pocket needs at least three laces.", MOST_COPIES),
        },
      },
      LACROSSE_CROSSE_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeLacrosseCrosse.Dimension;
