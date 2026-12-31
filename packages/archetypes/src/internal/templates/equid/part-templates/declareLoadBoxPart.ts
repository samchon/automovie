import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeLoadMount } from "../../../../templates/animals/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare a rigid side-mounted pack box leaf with its inner base port and outer grip site.
 */
export function declareLoadBoxPart(
  params: AutoMovieArchetypeLoadMount.ILoadParams,
): IAutoMoviePartLeaf {
  const halfThickness = scaled(0.5, params.thickness);
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.length,
        height: params.thickness,
        depth: params.height,
      },
      material: params.material ?? "wood",
      color: params.color ?? "#8a623c",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      base: partPort(
        [0, scaled(-0.5, params.thickness), 0],
        "base",
        PART_FRAMES.IDENTITY,
        params.fit,
      ),
      outer: partPort([0, halfThickness, 0], "support"),
    },
    sites: {
      rest: {
        frame: {
          xyz: [0, scaled(-0.5, params.thickness), 0],
          xyzw: PART_FRAMES.Y_TO_NEG_Y,
        },
        holds: {},
        surface: { type: "rectangle", width: params.length, depth: params.height },
      },
      grip: {
        frame: {
          xyz: [0, halfThickness, 0],
          xyzw: PART_FRAMES.IDENTITY,
        },
        holds: {},
        surface: { type: "rectangle", width: params.length, depth: params.height },
      },
    },
    drawing: params.drawing ?? dressOf(TACK_DRESSES.load, "load"),
  });
}
