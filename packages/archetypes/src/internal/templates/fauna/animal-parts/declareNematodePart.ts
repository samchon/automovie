import type {
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeNematode } from "../../../../templates/animals/AutoMovieArchetypeNematode";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { NEMATODE_COLORS } from "../nematode-geometry/NEMATODE_COLORS";
import type { PartMeasure } from "./PartMeasure";
import { profiledAnimalPart } from "./profiledAnimalPart";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative roundworm (nematode) assembly as a tapered articulated chain along `-Z`.
 */
export function declareNematodePart(
  input: AutoMovieArchetypeNematode.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.2;
  const diameter = input.diameter ?? 0.005;
  const taper = input.taper ?? [0.4, 0.75, 0.95, 1, 1, 0.9, 0.7, 0.35];
  const bend = input.bend ?? 40;
  const massKg = input.massKg ?? 0.004;
  const material: string = input.material ?? "cuticle";

  const count: number = taper.length;
  const segLen: PartMeasure = { operator: "/", left: length, right: count };

  return profiledAnimalPart(declareSegmentChainPart({
    segments: taper.map((share: number, i: number) => {
      const nextShare: number = taper[i + 1] ?? share;
      return {
        key: `link${i + 1}`,
        length: segLen,
        frontRadius: scaled(0.5, scaled(share, diameter)),
        backRadius: scaled(0.5, scaled(nextShare, diameter)),
        share: MEASURE.over(1, count),
        ...(i === 0 ? { drawing: input.drawing ?? ROUND_DRESSES.bar } : {}),
      };
    }),
    bend,
    totalKg: massKg,
    material,
    color: NEMATODE_COLORS.body,
  }), { name: "taper", value: taper.length, least: 1, reason: "A body needs at least one section." });
}
