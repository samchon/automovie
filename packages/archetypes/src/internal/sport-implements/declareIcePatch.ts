import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/** A level slab of freshwater ice with its upper face at Y = 0. */
export function declareIcePatch(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeIcePatch.Dimension>,
  params: AutoMovieArchetypeIcePatch.IParams,
): IAutoMovieModelDeclaration<"top", AutoMovieArchetypeIcePatch.Dimension> {
  const colors = { ...SPORT_COLORS.icePatch, ...params.colors };
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "icePatch",
    name: "level ice patch",
    draw,
    parts: [
      {
        id: "ice",
        color: colors.ice,
        surface: "ice",
        shape: { type: "box", width, height: thickness, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ice", align: { y: "max" } } },
    ],
    sites: touching([
      {
        id: "top",
        materialPart: "ice",
        at: { part: "ice", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: { density: MATERIAL_DENSITIES.ice, material: "ice" },
  };
}
