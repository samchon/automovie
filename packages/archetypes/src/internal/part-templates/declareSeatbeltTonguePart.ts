import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a rigid seatbelt latch tongue leaf exposing webbing `mouth`, buckle `tip` and `grip`.
 */
export function declareSeatbeltTonguePart(params: {
  readonly width?: Measure;
  readonly length?: Measure;
  readonly thickness?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartLeaf {
  const width: Measure = params.width ?? 0.052;
  const length: Measure = params.length ?? 0.078;
  const thickness: Measure = params.thickness ?? 0.004;
  const material: string = params.material ?? "steel";
  const halfLength: Measure = scaled(0.5, length);
  const negHalfLength: Measure = scaled(-0.5, length);

  return A.leaf({
    element: {
      shape: { type: "box", width, height: length, depth: thickness },
      material,
      weight: { type: "measured", kg: params.kg ?? 0.045 },
    },
    ports: {
      base: partPort([0, 0, 0], "base"),
      tip: partPort([0, negHalfLength, 0], "support", PART_FRAMES.Y_TO_NEG_Y),
    },
    sites: {
      mouth: {
        frame: partFrame([0, halfLength, 0]),
        surface: { type: "rectangle", width: scaled(0.85, width), depth: thickness },
        material,
      },
      tip: {
        frame: partFrame([0, negHalfLength, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width: scaled(0.45, width), depth: thickness },
        material,
      },
      grip: {
        frame: partFrame([0, scaled(0.15, length), scaled(0.5, thickness)], PART_FRAMES.Y_TO_POS_Z),
        surface: { type: "rectangle", width, depth: scaled(0.45, length) },
        material: "plastic",
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
