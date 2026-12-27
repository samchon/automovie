import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare one hinged foot pedal assembly with its own pivot axis and press surface.
 */
export function declarePedalPart(
  params: AutoMovieArchetypeKeyBank.IPedalParams,
): IAutoMoviePartAssembly {
  const halfThickness = scaled(0.5, params.thickness);
  const bracket = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });
  const plate = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.width,
        height: params.thickness,
        depth: params.depth,
      },
      material: params.material ?? "brass",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      hinge: partPort([0, 0, scaled(-0.5, params.depth)], "base", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      push: {
        frame: { xyz: [0, halfThickness, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width: params.width, depth: params.depth },
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  return AutoMovieArchetypePart.assemble({
    base: "bracket",
    uses: {
      bracket: AutoMovieArchetypePart.use(bracket),
      plate: AutoMovieArchetypePart.use(plate),
    },
    joins: {
      depress: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("bracket", "pivot"),
        AutoMovieArchetypePart.ref("plate", "hinge"),
        [0, params.travel],
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("bracket", "base"),
    },
    controls: {
      depress: { joint: "depress" },
    },
    sites: {
      push: AutoMovieArchetypePart.ref("plate", "push"),
    },
  });
}
