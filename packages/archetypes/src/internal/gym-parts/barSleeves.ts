import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { declareSleevePart } from "./declareSleevePart";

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
    declareSleevePart({ ...sleeve, fitSpec, clearance, plates });
  const leftSleeve = side(leftPlates);
  const same = leftPlates === rightPlates || (!leftPlates?.length && !rightPlates?.length);
  return { leftSleeve, rightSleeve: same ? leftSleeve : side(rightPlates) };
}
