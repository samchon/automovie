import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
import type {
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { IArchetypeFamily } from "./IArchetypeFamily";
import { declaredModelLimit } from "./declaredModelLimit";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";

/**
 * A family refuses each dimension fixed outside its band (or its active
 * authored limit), or a count fixed to a fraction, and the refusal names that
 * dimension.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyRefusals(
  family: IArchetypeFamily,
): string[] {
  return Object.entries(family.BANDS).flatMap(
    ([dimension, band]: [string, IAutoMovieModelBand]): string[] => {
      const limit = declaredModelLimit(
        family.create({ [dimension]: band.minimum }, 1).draw,
        dimension,
      );
      const outside: number[] = limit !== undefined
        ? [
            ...(typeof limit.minimum === "number"
              ? [
                  limit.open === "minimum" || limit.open === "both"
                    ? limit.minimum
                    : limit.minimum - 1,
                ]
              : []),
            ...(typeof limit.maximum === "number"
              ? [limit.maximum > 0 ? limit.maximum * 2 : limit.maximum + 1]
              : []),
            Number.NaN,
            Number.POSITIVE_INFINITY,
          ]
        : [
            band.minimum > 0 ? band.minimum / 2 : band.minimum - 1,
            band.maximum > 0 ? band.maximum * 2 : band.maximum + 1,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            ...(band.whole === true && band.maximum > band.minimum
              ? [band.minimum + 0.5]
              : []),
          ];
      return outside.flatMap((value: number): string[] => {
        const built = compiler.model.compile(family.create({ [dimension]: value }, 1));
        if (built.success) return [`${dimension} at ${value} is accepted`];
        return built.errors.some(
          ({ segments }) => segments.includes(dimension),
        )
          ? []
          : [
              `${dimension} at ${value} is refused for another reason: ${explainArchetypeRefusal(built)}`,
            ];
      });
    },
  );
}
