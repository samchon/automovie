import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partPort } from "./partPort";

/**
 * Declare one sliding key assembly exposing its downward press control and top touch face.
 */
export function declareKeyPart(
  params: AutoMovieArchetypeKeyBank.IKeyParams,
): IAutoMoviePartAssembly {
  const halfHeight = scaled(0.5, params.height);
  const slot = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    track: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Y),
  });
  const cap = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.width,
        height: params.height,
        depth: params.length,
      },
      material: params.material ?? "plastic",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      mount: partPort([0, scaled(-0.5, params.height), 0], "base", PART_FRAMES.Y_TO_NEG_Y),
    },
    sites: {
      face: {
        frame: { xyz: [0, halfHeight, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width: params.width, depth: params.length },
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  return AutoMovieArchetypePart.assemble({
    base: "slot",
    uses: {
      slot: AutoMovieArchetypePart.use(slot),
      cap: AutoMovieArchetypePart.use(cap),
    },
    joins: {
      press: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("slot", "track"),
        AutoMovieArchetypePart.ref("cap", "mount"),
        [0, params.stroke],
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("slot", "base"),
    },
    controls: {
      press: { joint: "press" },
    },
    sites: {
      face: AutoMovieArchetypePart.ref("cap", "face"),
    },
  });
}
