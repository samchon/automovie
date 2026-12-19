import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** A level A4 clipboard, held at its near edge at `+Z`. */
export function createClipboardArchetype(
  params: AutoMovieArchetypeClipboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeClipboard.Affordance,
  AutoMovieArchetypeClipboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStationery("clipboard", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, length, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeClipboard.Dimension, number>>;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: STATIONERY_DRAW_NAMES.clipboard,
    dimensions: dimensions.value,
    parts: [
      {
        id: "board",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#8a6a4a",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "board", align: { z: "max" } },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "board", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
