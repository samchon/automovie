import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_CANOE } from "./BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { thwartBoatHull } from "./thwartBoatHull";

/**
 * Fit a tandem canoe's two fixed seats, both facing the bow, at the drawn seat
 * height over the bottom.
 */
export function outfitCanoeHull(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  { d, beam, bottom }: IBoatConstructionHull,
): void {
  const seat: number = bottom + d.seatHeight!;
  thwartBoatHull(
    builder,
    "thwart0",
    seat,
    BOAT_RECIPE_CANOE.bow,
    beam * BOAT_RECIPE_ESTIMATES.seats.canoeBow,
    1,
  );
  thwartBoatHull(
    builder,
    "thwart1",
    seat,
    -BOAT_RECIPE_CANOE.stern,
    beam * BOAT_RECIPE_ESTIMATES.seats.canoeStern,
    1,
  );
}
