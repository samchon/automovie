import type {
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { MEASURE } from "../authored-measures/MEASURE";
import { turnedForm } from "../detail-forms/turnedForm";
import { SNAKE_COLORS } from "../snake-geometry/SNAKE_COLORS";
import type { PartMeasure } from "./PartMeasure";
import { profiledAnimalPart } from "./profiledAnimalPart";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative snake assembly as an articulated chain of tapered body links along `-Z`.
 */
export function declareSnakePart(
  input: AutoMovieArchetypeSnake.IPartParams,
  reference: typeof AutoMovieArchetypeSnake.REFERENCE,
): IAutoMoviePartAssembly {
  const length = input.length ?? 1.2;
  const radii: readonly PartMeasure[] = input.radii ?? reference.radii;
  const bend = input.bend ?? 35;
  const massKg = input.massKg ?? reference.mass;
  const material: string = input.material ?? "scale";

  const ends = radii.slice(1);
  const count = ends.length;
  const segLen: PartMeasure = { operator: "/", left: length, right: count };

  return profiledAnimalPart(declareSegmentChainPart({
    segments: ends.map((backRadius, i) => ({
      key: i === 0 ? "head" : `body${i}`,
      length: segLen,
      frontRadius: i === 0 && input.headRadius !== undefined ? input.headRadius : radii[i]!,
      backRadius,
      share: MEASURE.over(1, count),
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
  }), { name: "radii", value: radii.length, least: 2, reason: "A link needs a radius at both ends." });
}
