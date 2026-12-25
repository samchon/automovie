import type { IAutoMovieModelBand } from "@automovie/interface";

import type { IArchetypeFamily } from "./IArchetypeFamily";
import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
import { declaredModelLimit } from "./declaredModelLimit";
import { inspectArchetypeFault } from "./inspectArchetypeFault";

/**
 * A family draws each dimension fixed outside its band (or its active authored
 * limit), or a count fixed to a fraction, and names that dimension as the fault.
 * A single published size gives way to any other of its sign.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyFaults(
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
        : band.minimum === band.maximum
          ? [-band.maximum || -1, Number.NaN, Number.POSITIVE_INFINITY]
          : [
            band.minimum > 0 ? band.minimum / 2 : band.minimum - 1,
            band.maximum > 0 ? band.maximum * 2 : band.maximum + 1,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            ...(band.whole === true && band.maximum > band.minimum
              ? [band.minimum + 0.5]
              : []),
          ];
      return outside.flatMap((value: number): string[] =>
        inspectArchetypeFault(
          compiler.model.compile(family.create({ [dimension]: value }, 1)),
          dimension,
          value,
        ),
      );
    },
  );
}
