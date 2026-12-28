import type {
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { GROOMING_BRUSH_COLORS } from "../animal-care-props/GROOMING_BRUSH_COLORS";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

const BRUSH_DEFAULTS: Readonly<
  Record<string, { readonly length: number; readonly width: number; readonly bristle: number }>
> = {
  covalliero: { length: 0.2, width: 0.095, bristle: 0.025 },
  eziGroom: { length: 0.185, width: 0.085, bristle: 0.028 },
  specimen: { length: 0.19, width: 0.09, bristle: 0.026 },
};

/**
 * Pure declarative horse grooming brush leaf exposing `grip` on the back and `face` on the bristles.
 */
export function declareGroomingBrushPart(input: {
  readonly model?: "covalliero" | "eziGroom" | "specimen";
  readonly length?: PartMeasure;
  readonly width?: PartMeasure;
  readonly bristle?: PartMeasure;
  readonly backThickness?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartLeaf {
  const preset = BRUSH_DEFAULTS[input.model ?? "covalliero"] ?? {
    length: 0.2,
    width: 0.095,
    bristle: 0.025,
  };
  const length = input.length ?? preset.length;
  const width = input.width ?? preset.width;
  const bristle = input.bristle ?? preset.bristle;
  const backThickness = input.backThickness ?? 0.02;
  const totalHeight = sum(backThickness, bristle);
  const halfHeight = scaled(0.5, totalHeight);

  return A.leaf({
    element: {
      shape: { type: "box", width, height: totalHeight, depth: length },
      material: input.material ?? "wood",
      color: GROOMING_BRUSH_COLORS.back,
      weight: { type: "measured", kg: input.massKg ?? 0.2 },
    },
    ports: {
      base: partPort([0, scaled(-1, halfHeight), 0], "base", PART_FRAMES.IDENTITY),
      top: partPort([0, halfHeight, 0], "support", PART_FRAMES.IDENTITY),
    },
    sites: {
      grip: {
        frame: { xyz: [0, halfHeight, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width, depth: length },
      },
      face: {
        frame: { xyz: [0, scaled(-1, halfHeight), 0], xyzw: PART_FRAMES.Y_TO_NEG_Y },
        surface: { type: "rectangle", width, depth: length },
      },
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.groomingBrush, "back"),
  });
}
