import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare a circular weight plate leaf with an authored bore fit and stacking port.
 */
export function declareSleevePlatePart(
  params: AutoMovieArchetypeSleeve.IPlateParams,
): IAutoMoviePartLeaf {
  const outerRadius = scaled(0.5, params.outerDiameter);
  const boreRadius = scaled(0.5, params.boreDiameter);
  const fit =
    params.fit ??
    ({
      spec: params.fitSpec ?? "olympic-sleeve",
      radius: boreRadius,
      clearance: params.clearance ?? [0, 0.002],
    } as const);
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: outerRadius, inner: boreRadius },
          { y: params.thickness, outer: outerRadius, inner: boreRadius },
        ],
      },
      material: params.material ?? "cast-iron",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY, fit),
      next: partPort([0, params.thickness, 0], "support", PART_FRAMES.IDENTITY, fit),
    },
    sites: {
      grip: {
        frame: {
          xyz: [0, scaled(0.5, params.thickness), 0],
          xyzw: PART_FRAMES.IDENTITY,
        },
        surface: {
          type: "round",
          radius: outerRadius,
          thickness: params.thickness,
        },
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
