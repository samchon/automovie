import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStageCarriage } from "../../models/weapons/AutoMovieArchetypeStageCarriage";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare a reusable carriage wheel leaf with bore fit, tread origin and rim grip.
 */
export function declareCarriageWheelPart(
  params: AutoMovieArchetypeStageCarriage.IWheelParams,
): IAutoMoviePartLeaf {
  const halfWidth = scaled(0.5, params.width);
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-0.5, params.width), outer: params.radius, inner: params.boreRadius },
          { y: halfWidth, outer: params.radius, inner: params.boreRadius },
        ],
      },
      material: params.material ?? "wood",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      bore: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY, params.fit),
      tread: partPort([0, scaled(-0.5, params.width), 0], "support", PART_FRAMES.IDENTITY),
    },
    sites: {
      rim: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: {
          type: "round",
          radius: params.radius,
          thickness: params.width,
        },
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
