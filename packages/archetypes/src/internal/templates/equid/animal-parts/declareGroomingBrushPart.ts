import type {
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";
import { GROOMING_BRUSH_COLORS } from "../animal-care-props/GROOMING_BRUSH_COLORS";
import { GROOMING_BRUSH_MODELS } from "../animal-care-props/GROOMING_BRUSH_MODELS";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";

/** Estimated dimensions in metres for an unbranded specimen. */
const SPECIMEN = { length: 0.19, width: 0.09, bristle: 0.026 } as const;

/**
 * Pure declarative horse grooming brush leaf exposing `grip` on the back and `face` on the bristles.
 */
export function declareGroomingBrushPart(
  input: AutoMovieArchetypeGroomingBrush.IPartParams = {},
): IAutoMoviePartLeaf {
  const preset = input.model === "specimen" ? SPECIMEN : GROOMING_BRUSH_MODELS[input.model ?? "covalliero"];
  const length = input.length ?? preset.length;
  const width = input.width ?? preset.width;
  const bristle = input.bristle ?? preset.bristle;
  const backThickness = input.backThickness ?? 0.02;
  const totalHeight = sum(backThickness, bristle);
  const halfHeight = scaled(0.5, totalHeight);

  const block = AutoMovieArchetypeBlock.part({
    width,
    height: totalHeight,
    depth: length,
    matter: {
      material: input.material ?? "wood",
      color: GROOMING_BRUSH_COLORS.back,
      weight: { type: "measured", kg: input.massKg ?? 0.2 },
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.groomingBrush, "back"),
  });
  return {
    ...block,
    ports: {
      base: partPort([0, scaled(-1, halfHeight), 0], "base", PART_FRAMES.IDENTITY),
      top: partPort([0, halfHeight, 0], "support", PART_FRAMES.IDENTITY),
    },
    sites: {
      grip: {
        frame: { xyz: [0, halfHeight, 0], xyzw: PART_FRAMES.IDENTITY },
        holds: {},
        surface: { type: "rectangle", width, depth: length },
      },
      face: {
        frame: { xyz: [0, scaled(-1, halfHeight), 0], xyzw: PART_FRAMES.Y_TO_NEG_Y },
        holds: {},
        surface: { type: "rectangle", width, depth: length },
      },
    },
  };
}
