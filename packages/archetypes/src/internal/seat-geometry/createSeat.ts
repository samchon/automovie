import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { addSeatArticulations } from "./addSeatArticulations";
import { addSeatLifts } from "./addSeatLifts";
import { declareSeat } from "./declareSeat";
import { drawSeat } from "./drawSeat";

/** A chair, stool, bench or sofa with its measured contacts. */
export function createSeat(
  params: AutoMovieArchetypeSeat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  AutoMovieArchetypeSeat.Dimension
> {
  // Every other kind seats one.
  const places: number =
    params.kind === "bench" ||
    params.kind === "backlessBench" ||
    params.kind === "sofa"
      ? params.places
      : 1;
  return addSeatLifts(
    addSeatArticulations(
      declareSeat(drawSeat(params, places, seed), params, places),
      params,
    ),
    params,
  );
}
