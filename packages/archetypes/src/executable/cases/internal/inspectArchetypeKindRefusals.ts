import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";

/**
 * Every banded dimension a selecting family accepts beyond its kind's band, or
 * refuses for a reason that does not name it: each kind's every banded
 * dimension is asked at twice its band's maximum.
 *
 * @param bands The selector's bands, by kind.
 * @param create The selector, building one kind with one dimension.
 */
export function inspectArchetypeKindRefusals<K extends string>(
  bands: Readonly<Record<K, Readonly<Partial<Record<string, IAutoMovieModelBand>>>>>,
  create: (
    kind: K,
    dimensions: Readonly<Record<string, number>>,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>,
): string[] {
  return (Object.keys(bands) as K[]).flatMap((kind: K): string[] =>
    Object.entries(bands[kind]).flatMap(
      ([dimension, band]: [string, IAutoMovieModelBand | undefined]): string[] => {
        if (band === undefined) return [];
        const value: number = band.maximum > 0 ? band.maximum * 2 : band.maximum + 1;
        const built: AutoMovieArchetype.IAdmission<AutoMovieArchetype> = create(
          kind,
          { [dimension]: value },
        );
        if (built.success) return [`${kind} ${dimension} at ${value} is accepted`];
        return built.errors.some(
          (error: IAutoMovieArchetypeError): boolean =>
            error.axis === dimension ||
            error.path === dimension ||
            error.reason.includes(dimension),
        )
          ? []
          : [
              `${kind} ${dimension} at ${value} is refused for another reason: ${explainArchetypeRefusal(built)}`,
            ];
      },
    ),
  );
}
