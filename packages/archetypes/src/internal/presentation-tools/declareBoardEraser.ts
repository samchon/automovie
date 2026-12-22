import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** A board eraser resting on its felt, its long side along `X`. */
export function declareBoardEraser(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const bodyHeight = { dimension: "bodyHeight" } as const;
  const feltThickness = { dimension: "feltThickness" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boardEraser",
    name: "board eraser",
    draw,
    stands: true,
    parts: [
      boxPart("felt", length, feltThickness, width, "#3d3f46"),
      boxPart("body", length, bodyHeight, width, "#c4432f"),
    ],
    connections: [
      placeAt("felt", {}, { y: "min" }),
      placeAt("body", { y: feltThickness }, { y: "min" }),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: width,
        length,
      },
      {
        id: "feltFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "felt",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: width,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
