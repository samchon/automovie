import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { addSeatArticulations } from "./addSeatArticulations";
import { addSeatLifts } from "./addSeatLifts";
import { declareSeat } from "./declareSeat";
import { drawSeat } from "./drawSeat";
import { SEAT_FORMS } from "./SEAT_FORMS";

/** A chair, stool, bench or sofa with its measured contacts. */
export function createSeat(
  params: AutoMovieArchetypeSeat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  AutoMovieArchetypeSeat.Dimension
> {
  const form = params.form ?? SEAT_FORMS[params.kind];
  const places: number = form.shared ? (params.places ?? 1) : 1;
  return addSeatLifts(
    addSeatArticulations(
      declareSeat(drawSeat(params, form, places, seed), params, form, places),
      form,
    ),
    form,
    params.footHeight !== undefined,
  );
}
