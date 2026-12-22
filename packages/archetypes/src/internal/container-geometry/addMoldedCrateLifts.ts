import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";

/** The middle of a grip in from the front or rear rim, metres: authored. */
const END: number = 0.07;

/**
 * Adds the corner lift grips of a molded crate, under its side rims between
 * the ribs.
 */
export function addMoldedCrateLifts(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeMoldedCrate.Affordance,
    AutoMovieArchetypeMoldedCrate.Dimension
  >,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMoldedCrate.Affordance,
  AutoMovieArchetypeMoldedCrate.Dimension
> {
  return {
    ...declaration,
    sites: [
      ...(declaration.sites ?? []),
      ...declareLiftSites<AutoMovieArchetypeMoldedCrate.Dimension>({
        left: "rim-z-1",
        right: "rim-z--1",
        end: END,
        aperture: { part: "rim-z-1" },
      }),
    ],
  };
}
