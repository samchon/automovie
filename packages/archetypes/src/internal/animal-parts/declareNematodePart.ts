import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { NEMATODE_COLORS } from "../nematode-geometry/NEMATODE_COLORS";
import type { PartMeasure } from "./PartMeasure";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative roundworm (nematode) assembly as a tapered articulated chain along `-Z`.
 */
export function declareNematodePart(input: {
  readonly length?: PartMeasure;
  readonly diameter?: PartMeasure;
  readonly taper?: readonly number[];
  readonly bend?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.2;
  const diameter = input.diameter ?? 0.005;
  const taper = input.taper ?? [0.4, 0.75, 0.95, 1, 1, 0.9, 0.7, 0.35];
  const bend = input.bend ?? 40;
  const massKg: number = input.massKg ?? 0.004;
  const material: string = input.material ?? "cuticle";

  const count: number = Math.max(1, taper.length);
  const segLen = scaled(1 / count, length);

  return declareSegmentChainPart({
    segments: taper.map((share: number, i: number) => {
      const nextShare: number = taper[Math.min(i + 1, count - 1)]!;
      return {
        key: `link${i + 1}`,
        length: segLen,
        frontRadius: scaled(0.5 * share, diameter),
        backRadius: scaled(0.5 * nextShare, diameter),
        share: 1 / count,
        ...(i === 0 ? { drawing: input.drawing ?? ROUND_DRESSES.bar } : {}),
      };
    }),
    bend,
    totalKg: massKg,
    material,
    color: NEMATODE_COLORS.body,
  });
}
