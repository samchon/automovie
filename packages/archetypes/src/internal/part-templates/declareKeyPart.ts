import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { AutoMovieArchetypeKeyField } from "../../templates/AutoMovieArchetypeKeyField";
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

  return AutoMovieArchetypeKeyField.part({
    base: "slot",
    body: slot,
    keys: {
      cap: {
        part: cap,
        at: AutoMovieArchetypePart.ref("slot", "track"),
        demand: { mount: "mount", sites: { face: {} } },
        joinName: "press",
        stroke: params.stroke,
        publish: { sites: { face: "face" } },
      },
    },
    publish: { ports: { base: AutoMovieArchetypePart.ref("slot", "base") } },
  });
}
