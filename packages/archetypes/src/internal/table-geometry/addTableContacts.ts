import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { sum } from "../authored-measures/sum";
import { TABLE_LEG_INSET } from "./TABLE_LEG_INSET";
import { TABLE_PUPIL_TOP } from "./TABLE_PUPIL_TOP";
import { TABLE_TOP } from "./TABLE_TOP";

/** Depth of the strip along the front edge offered to a perching person, metres. */
const PERCH_DEPTH: number = 0.15;

/** The grip line in from the edge it follows, metres. */
const SIDE: number = 0.03;

/** The middle of a grip past the axis of the leg at its corner, metres. */
const PAST_LEG: number = 0.1;

/** The middle of a grip in from the end of an altar's top, metres. */
const END: number = 0.1;

/**
 * Adds the front edge to perch on to every table, and the corner lift grips
 * to the tables whose top's underside is free: on legs along the side edges, on
 * an altar's pedestals along the front and rear edges.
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
            parts: {
              frontLeftLift: "top",
              frontRightLift: "top",
              rearLeftLift: "top",
              rearRightLift: "top",
            },
            along: "z",
            x: SIDE,
            z: sum<AutoMovieArchetypeTable.Dimension>(TABLE_LEG_INSET, PAST_LEG),
            aperture: kind === "pupilDesk" ? TABLE_PUPIL_TOP : TABLE_TOP,
          })
        : []),
      ...(kind === "altar"
        ? declareLiftSites<AutoMovieArchetypeTable.Dimension>({
            parts: {
              frontLeftLift: "top",
              frontRightLift: "top",
              rearLeftLift: "top",
              rearRightLift: "top",
            },
            along: "x",
            x: END,
            z: SIDE,
            aperture: TABLE_TOP,
          })
        : []),
    ],
  };
}
