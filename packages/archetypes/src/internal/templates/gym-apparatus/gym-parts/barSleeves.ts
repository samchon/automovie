import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";

/**
 * The two equal sleeves of a bar, each with its own plates.
 *
 * @param sleeve One of them without its plates.
 * @param loading What the author puts on either.
 */
export function barSleeves(
  sleeve: Pick<
    AutoMovieArchetypeSleeve.ISleeveParams,
    "length" | "diameter" | "collarWidth" | "kg" | "color"
  >,
  loading: AutoMovieArchetypeSleeve.ILoading,
): Readonly<Record<"leftSleeve" | "rightSleeve", IAutoMoviePartAssembly>> {
  const { fitSpec, clearance, leftPlates, rightPlates } = loading;
  const side = (
    plates: AutoMovieArchetypeSleeve.ILoading["leftPlates"],
  ): IAutoMoviePartAssembly =>
    AutoMovieArchetypeSleeve.create({ ...sleeve, fitSpec, clearance, plates });
  return { leftSleeve: side(leftPlates), rightSleeve: side(rightPlates) };
}
