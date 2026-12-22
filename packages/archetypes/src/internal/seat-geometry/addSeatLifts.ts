import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";

/** The grip line in from a side face, metres: an authored finger depth. */
const SIDE: number = 0.03;

/** The middle of a grip in from the front or rear face, metres: authored. */
const END: number = 0.1;

/** Thickness of the edge the fingers hook under, metres: an authored choice. */
const EDGE: number = 0.04;

/**
 * Adds the corner lift grips to the seats heavy enough to carry between
 * people: the armchair and benches under the seat slab, the sofa under its
 * plinth.
 */
export function addSeatLifts(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeSeat.Affordance,
    AutoMovieArchetypeSeat.Dimension
  >,
  params: AutoMovieArchetypeSeat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  AutoMovieArchetypeSeat.Dimension
> {
  if (
    params.kind !== "armchair" &&
    params.kind !== "sofa" &&
    params.kind !== "bench" &&
    params.kind !== "backlessBench"
  )
    return declaration;
  const part = params.kind === "sofa" ? "plinth" : "seat";
  return {
    ...declaration,
    sites: [
      ...(declaration.sites ?? []),
      ...declareLiftSites<AutoMovieArchetypeSeat.Dimension>({
        left: part,
        right: part,
        side: SIDE,
        end: END,
        aperture: EDGE,
      }),
    ],
  };
}
