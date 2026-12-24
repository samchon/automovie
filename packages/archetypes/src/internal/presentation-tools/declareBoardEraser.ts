import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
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
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const bodyHeight = quantity<Dimension>("bodyHeight");
  const feltThickness = quantity<Dimension>("feltThickness");
  const outline = roundedOutline(length, width, scaled(build.corner, width));
  const backing = scaled(build.backing, bodyHeight);
  const ridgeLength = scaled(build.ridge.length, length);
  const ridgeWidth = scaled(build.ridge.width, width);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boardEraser",
    name: "board eraser",
    draw,
    stands: true,
    relations: [{ type: "on", things: ["ridge"], of: "backing" }],
    parts: [
      extrudedPart("felt", outline, feltThickness, "#3d3f46"),
      extrudedPart("backing", outline, backing, "#c4432f"),
      bevelledBlock(
        "ridge",
        {
          x: ridgeLength,
          y: scaled(1 - build.backing, bodyHeight),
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
        { y: sum(feltThickness, backing) },
        { y: "min" },
      ),
    ],
    sites: touching([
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
        length: ridgeLength,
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
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
