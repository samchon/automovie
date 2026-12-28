import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { SNAKE_COLORS } from "../snake-geometry/SNAKE_COLORS";
import type { PartMeasure } from "./PartMeasure";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative snake assembly as an articulated chain of tapered body links along `-Z`.
 */
export function declareSnakePart(input: {
  readonly length?: PartMeasure;
  readonly headRadius?: PartMeasure;
  readonly radii?: readonly PartMeasure[];
  readonly bend?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.2;
  const radii: readonly PartMeasure[] = input.radii ?? [
    0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013,
    0.013, 0.008, 0.002,
  ];
  const bend = input.bend ?? 35;
  const massKg: number = input.massKg ?? 0.45;
  const material: string = input.material ?? "scale";

  const count: number = Math.max(1, radii.length - 1);
  const segLen = scaled(1 / count, length);

  return declareSegmentChainPart({
    segments: Array.from({ length: count }, (_, i) => ({
      key: i === 0 ? "head" : `body${i}`,
      length: segLen,
      frontRadius: i === 0 && input.headRadius !== undefined ? input.headRadius : radii[i]!,
      backRadius: radii[i + 1]!,
      share: 1 / count,
      color: i === 0 ? SNAKE_COLORS.head : SNAKE_COLORS.body,
      ...(i === 0
        ? {
            drawing:
              input.drawing ??
              turnedForm([
                [0.45, 0],
                [0.85, 0.25],
                [1, 0.55],
                [0.92, 0.85],
                [0.85, 1],
              ]),
          }
        : {}),
    })),
    bend,
    totalKg: massKg,
    material,
    color: SNAKE_COLORS.body,
  });
}
