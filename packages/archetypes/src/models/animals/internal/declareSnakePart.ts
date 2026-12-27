import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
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
      ...(i === 0 && input.drawing !== undefined ? { drawing: input.drawing } : {}),
    })),
    bend,
    totalKg: massKg,
    material,
  });
}
