import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare an open ring handle leaf preserving its finger bore and separate grip metadata.
 */
export function declareRingHandlePart(
  params: AutoMovieArchetypeShear.IRingHandleParams,
): IAutoMoviePartLeaf {
  const innerRadius = scaled(0.5, params.ringBore);
  const outerRadius = sum(innerRadius, params.rimWidth);
  const rimHeight = params.rimHeight ?? params.rimWidth;
  const halfHeight = scaled(0.5, rimHeight);
  const negHalfHeight = scaled(-0.5, rimHeight);
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "ring",
        profile: [
          { x: innerRadius, y: negHalfHeight },
          { x: outerRadius, y: negHalfHeight },
          { x: outerRadius, y: halfHeight },
          { x: innerRadius, y: halfHeight },
        ],
      },
      material: params.material ?? "steel",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      mount: partPort([0, 0, outerRadius], "base", PART_FRAMES.IDENTITY, params.fit),
    },
    sites: {
      grip: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: {
          type: "round",
          radius: innerRadius,
          thickness: params.rimWidth,
        },
        ...(params.holds !== undefined ? { holds: params.holds } : {}),
        ...(params.gripMaterial !== undefined ? { material: params.gripMaterial } : {}),
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
