import type { IAutoMovieHumanInput } from "@automovie/interface";

import type { IHumanMeasure } from "./IHumanMeasure";

/** One dimension of one hand or foot, where it is stated. */
export function humanPairMeasure(
  extremities: IAutoMovieHumanInput.IParameters["extremities"],
  row: IHumanMeasure.IPair,
  side: "left" | "right",
): number | undefined {
  return row.part === "hands"
    ? extremities?.hands?.[side]?.[row.field]
    : extremities?.feet?.[side]?.[row.field];
}
