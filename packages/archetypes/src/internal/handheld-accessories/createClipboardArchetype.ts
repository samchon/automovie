import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** A level A4 clipboard, held at its near edge at `+Z`. */
export function createClipboardArchetype(
  params: AutoMovieArchetypeClipboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClipboard.Affordance,
  StationeryDrawDimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const { location, id, model } = params;
  const draw = drawStationery("clipboard", {}, seed, model);
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.clipboard,
    draw,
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
  };
}
