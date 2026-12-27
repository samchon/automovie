import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare one rigid shear blade leaf with pivot port, handle mount port, cutting edge and tip.
 */
export function declareShearBladePart(
  params: AutoMovieArchetypeShear.IBladeParams,
): IAutoMoviePartLeaf {
  const halfLength = scaled(0.5, params.bladeLength);
  const halfThickness = scaled(0.5, params.thickness);
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.bladeWidth,
        height: params.thickness,
        depth: params.bladeLength,
      },
      material: params.material ?? "steel",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      pivot: partPort(
        [
          0,
          params.pivotSide === "top" ? halfThickness : scaled(-0.5, params.thickness),
          scaled(-0.5, params.bladeLength),
        ],
        params.pivotSide === "top" ? "support" : "base",
        PART_FRAMES.IDENTITY,
        params.pivotFit,
      ),
      handleMount: partPort(
        [0, 0, scaled(-1, params.shankLength)],
        "support",
        PART_FRAMES.IDENTITY,
        params.handleFit,
      ),
    },
    sites: {
      cutEdge: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.Y_TO_POS_X },
        surface: { type: "span", length: params.bladeLength },
      },
      tip: {
        frame: { xyz: [0, 0, halfLength], xyzw: PART_FRAMES.Y_TO_POS_Z },
        surface: { type: "point" },
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
