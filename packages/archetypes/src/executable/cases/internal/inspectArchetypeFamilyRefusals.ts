import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";

/**
 * A family refuses each dimension fixed outside its band, or a count fixed to a
 * fraction, and the refusal names that dimension.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyRefusals(
  family: IArchetypeFamily,
): string[] {
  return Object.entries(family.BANDS).flatMap(
    ([dimension, band]: [string, IAutoMovieModelBand]): string[] => {
      const outside: number[] = [
        band.minimum > 0 ? band.minimum / 2 : band.minimum - 1,
        band.maximum > 0 ? band.maximum * 2 : band.maximum + 1,
        Number.NaN,
        Number.POSITIVE_INFINITY,
        ...(band.whole === true && band.maximum > band.minimum
          ? [band.minimum + 0.5]
          : []),
      ];
      return outside.flatMap((value: number): string[] => {
        const built: AutoMovieArchetype.IAdmission<AutoMovieArchetype> =
          family.create({ [dimension]: value }, 1);
        if (built.success) return [`${dimension} at ${value} is accepted`];
        return built.errors.some(
          (error: IAutoMovieArchetypeError): boolean =>
            error.axis === dimension ||
            error.path === dimension ||
            error.reason.includes(dimension),
        )
          ? []
          : [
              `${dimension} at ${value} is refused for another reason: ${explainArchetypeRefusal(built)}`,
            ];
      });
    },
  );
}
