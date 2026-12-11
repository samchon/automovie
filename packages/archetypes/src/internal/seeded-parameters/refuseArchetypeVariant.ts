import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refusedArchetypeConstruction } from "./refusedArchetypeConstruction";

/** Explain a variant choice before reading that variant's dependent bands. */
export function refuseArchetypeVariant(
  archetype: string,
  axis: string,
  value: string,
  variants: object,
): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
  return refusedArchetypeConstruction([new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value,
    feasible: {
      kind: "alternatives",
      values: Array.isArray(variants) ? variants : Object.keys(variants),
    },
    reason: `the chosen ${axis} does not name a supported variant`,
    fix: `select one of the documented ${axis} values`,
  })]);
}
