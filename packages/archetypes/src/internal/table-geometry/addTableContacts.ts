import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { TABLE_PUPIL_TOP } from "./TABLE_PUPIL_TOP";

/** How far back a person perching on the front edge sits, metres: authored. */
const PERCH_DEPTH: number = 0.15;

/** The grip line in from a side edge, metres: an authored finger depth. */
const SIDE: number = 0.03;

/** The middle of a grip in from the front or rear edge, clear of a leg. */
const END: number = 0.15;

/** Thickness of a top the fingers hook under, metres: the slab's thickness. */
const TOP: number = 0.04;

/**
 * Adds the front edge to perch on to every table, and the corner lift grips
 * to the tables on legs, whose top's underside is free.
 */
export function addTableContacts(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  >,
  params: AutoMovieArchetypeTable.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTable.Affordance,
  AutoMovieArchetypeTable.Dimension
> {
  const { kind } = params;
  const legged =
    kind === "dining" ||
    kind === "desk" ||
    kind === "coffee" ||
    kind === "workbench" ||
    kind === "pupilDesk";
  return {
    ...declaration,
    sites: [
      ...(declaration.sites ?? []),
      {
        id: "perchEdge",
        kind: "seat",
        at: { part: "top", align: { y: "max", z: "max" } },
        width: { dimension: "length" },
        depth: PERCH_DEPTH,
      },
      ...(legged
        ? declareLiftSites<AutoMovieArchetypeTable.Dimension>({
            left: "top",
            right: "top",
            side: SIDE,
            end: END,
            aperture: kind === "pupilDesk" ? TABLE_PUPIL_TOP : TOP,
          })
        : []),
    ],
  };
}
