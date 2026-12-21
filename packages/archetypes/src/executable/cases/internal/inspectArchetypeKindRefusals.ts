import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
import { declaredModelLimit } from "./declaredModelLimit";

import { explainArchetypeRefusal } from "./explainArchetypeRefusal";

/**
 * Every banded dimension a selecting family accepts beyond its kind's band, or
 * refuses for a reason that does not name it: each kind's every banded
 * dimension is asked at twice its band's maximum, or at its declared limit
 * boundary when the declaration replaces a provisional band with an authored limit.
 *
 * @param bands The selector's bands, by kind.
 * @param create The selector, building one kind with one dimension.
 */
export function inspectArchetypeKindRefusals<K extends string>(
  bands: Readonly<Record<K, Readonly<Partial<Record<string, IAutoMovieModelBand>>>>>,
  create: (
    kind: K,
    dimensions: Readonly<Record<string, number>>,
  ) => IAutoMovieModelDeclaration,
): string[] {
  return (Object.keys(bands) as K[]).flatMap((kind: K): string[] =>
    Object.entries(bands[kind]).flatMap(
      ([dimension, band]: [string, IAutoMovieModelBand | undefined]): string[] => {
        if (band === undefined) return [];
        const probe = create(kind, { [dimension]: band.minimum });
        const limit = declaredModelLimit(probe.draw, dimension);
        const value: number =
          limit !== undefined && limit.maximum === null
            ? typeof limit.minimum === "number"
              ? limit.open === "minimum" || limit.open === "both"
                ? limit.minimum
                : limit.minimum - 1
              : Number.NaN
            : band.maximum > 0
              ? band.maximum * 2
              : band.maximum + 1;
        const built = compiler.model.compile(create(
          kind,
          { [dimension]: value },
        ));
        if (built.success) return [`${kind} ${dimension} at ${value} is accepted`];
        return built.errors.some(
          ({ segments }) => segments.includes(dimension),
        )
          ? []
          : [
              `${kind} ${dimension} at ${value} is refused for another reason: ${explainArchetypeRefusal(built)}`,
            ];
      },
    ),
  );
}
