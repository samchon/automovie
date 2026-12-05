import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { BoatConstruction } from "./BoatConstruction";
import type { BoatConstructionOutfit } from "./BoatConstructionOutfit";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { thwartBoatHull } from "./thwartBoatHull";
import { BOAT_RECIPE_CANOE } from "./BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { AutoMovieArchetypeCanoe } from "../../vehicles/AutoMovieArchetypeCanoe";

/** Build a tandem canoe with two fixed seats facing the bow. */
export function createCanoeArchetype(
  params: AutoMovieArchetypeCanoe.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCanoe.Affordance,
  AutoMovieArchetypeCanoe.Dimension
> {
  return BoatConstruction("canoe", params, seed, outfit);
}

/**
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<BoatConstructionOutfit>[0],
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
