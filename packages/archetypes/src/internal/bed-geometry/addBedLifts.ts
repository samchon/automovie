import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";

/** The grip line in from a side face, metres: an authored finger depth. */
const SIDE: number = 0.03;

/** The middle of a grip in from the head or foot end, metres: authored. */
const END: number = 0.15;

/** Thickness of the edge the fingers hook under, metres: an authored choice. */
const EDGE: number = 0.03;

/**
 * Adds the corner lift grips to the beds that are carried: a platform bed by
 * its base and a loose mattress by itself. Wheeled, bunk and crib beds are
 * left as they are.
 */
export function addBedLifts(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  >,
  params: AutoMovieArchetypeBed.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  if (
    params.kind !== "single" &&
    params.kind !== "double" &&
    params.kind !== "mattress"
  )
    return declaration;
  const part = params.kind === "mattress" ? "mattress" : "base";
  return {
    ...declaration,
    sites: [
      ...(declaration.sites ?? []),
      ...declareLiftSites<AutoMovieArchetypeBed.Dimension>({
        left: part,
        right: part,
        side: SIDE,
        end: END,
        aperture: EDGE,
      }),
    ],
  };
}
