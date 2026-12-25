import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { touching } from "../contact-surfaces/touching";
import { CLIPBOARD_CLIP } from "./CLIPBOARD_CLIP";
import { CLIPBOARD_COLORS } from "./CLIPBOARD_COLORS";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { declareClipboardClip } from "./declareClipboardClip";
import { drawStationery } from "./drawStationery";

/**
 * A level clipboard, held at its near edge at `+Z`, with a lever clip across
 * its far one.
 */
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
  const { location, id, size } = params;
  const colors = { ...CLIPBOARD_COLORS, ...params.colors };
  const clip = declareClipboardClip(colors.clip);
  return {
    type: "model",
    location,
    id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.clipboard,
    draw: drawStationery(
      "clipboard",
      { ...CLIPBOARD_CLIP, ...params.clip, ...size },
      seed,
      params.model ?? (size === undefined ? undefined : "specimen"),
    ),
    parts: [
      {
        id: "board",
        shape: { type: "box", width, height: thickness, depth: length },
        color: colors.board,
        density: MATERIAL_DENSITIES.cardboard,
      },
      ...clip.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
      ...clip.connections,
    ],
    joints: clip.joints,
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: { part: "board", align: { z: "max" } },
        aperture: thickness,
        length: width,
      },
      {
        id: "face",
        at: { part: "board", align: { y: "max" } },
        width,
        depth: length,
      },
      ...clip.sites,
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
