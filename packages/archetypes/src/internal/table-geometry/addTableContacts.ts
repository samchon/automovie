import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { sitting } from "../contact-surfaces/sitting";

type Dimension = AutoMovieArchetypeTable.Dimension;

const TOPS = {
  frontLeftLift: "top",
  frontRightLift: "top",
  rearLeftLift: "top",
  rearRightLift: "top",
} as const;

/**
 * Adds the front edge to perch on to every table, and the corner lift grips
 * to the tables whose top's underside is free: on legs along the side edges, on
 * an altar's pedestals along the front and rear edges.
 */
export function addTableContacts(
  declaration: IAutoMovieModelDeclaration<
    AutoMovieArchetypeTable.Affordance,
    Dimension
  >,
  params: AutoMovieArchetypeTable.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTable.Affordance, Dimension> {
  const { kind } = params;
  const legged: boolean =
    kind === "dining" ||
    kind === "desk" ||
    kind === "coffee" ||
    kind === "workbench" ||
    kind === "pupilDesk";
  const inset = quantity<Dimension>("gripInset");
  const offset = quantity<Dimension>("gripOffset");
  const aperture = quantity<Dimension>("top");
  return {
    ...declaration,
    sites: touching([
      ...(declaration.sites ?? []),
      sitting({
        id: "perchEdge",
        at: { part: "top", align: { y: "max", z: "max" } },
        width: quantity<Dimension>("length"),
        depth: quantity<Dimension>("perchDepth"),
      }),
      ...(legged
        ? declareLiftSites<Dimension>({
            parts: TOPS,
            along: "z",
            x: inset,
            z: sum(quantity<Dimension>("legInset"), offset),
            aperture,
            // The edge is free from the leg on.
            length: scaled(2, offset),
          })
        : []),
      ...(kind === "altar"
        ? declareLiftSites<Dimension>({
            parts: TOPS,
            along: "x",
            x: offset,
            z: inset,
            aperture,
          })
        : []),
    ]),
  };
}
