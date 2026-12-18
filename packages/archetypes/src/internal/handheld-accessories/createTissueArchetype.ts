import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { drawCareItem } from "./drawCareItem";

/** A flat tissue centred in the XZ plane with its bottom at Y zero. */
export function createTissueArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass" | "thickness"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTissue.Affordance,
  AutoMovieArchetypeTissue.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("tissue", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeTissue.Dimension, number>>;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.tissue,
    dimensions: dimensions.value,
    parts: [
      {
        id: "sheet",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#f6f4f0",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sheet", align: { y: "min" } } },
    ],
    sites: [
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
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
