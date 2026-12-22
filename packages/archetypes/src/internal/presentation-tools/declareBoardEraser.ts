import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundedOutline } from "../device-parts/roundedOutline";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/**
 * A board eraser resting on its felt, its long side along `X`, under a moulded
 * back with a narrower ridge for the hand.
 */
export function declareBoardEraser(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const bodyHeight = quantity<Dimension>("bodyHeight");
  const feltThickness = quantity<Dimension>("feltThickness");
  const ridgeWidth = scaled(0.8, width);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boardEraser",
    name: "board eraser",
    draw,
    stands: true,
    parts: [
      extrudedPart(
        "felt",
        roundedOutline(length, width, scaled(0.1, width)),
        feltThickness,
        "#3d3f46",
      ),
      extrudedPart(
        "backing",
        roundedOutline(length, width, scaled(0.1, width)),
        scaled(0.3, bodyHeight),
        "#c4432f",
      ),
      bevelledBlock(
        "ridge",
        {
          x: scaled(0.94, length),
          y: scaled(0.7, bodyHeight),
          z: ridgeWidth,
        },
        scaled(0.15, bodyHeight),
        "#c4432f",
      ),
    ],
    connections: [
      placeAt("felt", {}, { z: "max" }, { x: 90 }),
      placeAt("backing", { y: feltThickness }, { z: "max" }, { x: 90 }),
      placeAt(
        "ridge",
        { y: sum(feltThickness, scaled(0.3, bodyHeight)) },
        { y: "min" },
      ),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "ridge",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: ridgeWidth,
        length: scaled(0.94, length),
      },
      {
        id: "feltFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "felt",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: width,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
