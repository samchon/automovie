import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/** A flat tissue centred in the XZ plane with its bottom at Y zero. */
export function createTissueArchetype(
  params: AutoMovieArchetypeTissue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTissue.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.tissue,
    draw: drawCareItem("tissue", params, seed),
    parts: [
      {
        id: "sheet",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#f6f4f0",
        ...sheetOf(params.sheet, "z", ["grip"]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sheet", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "sheet" },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "sheet", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
