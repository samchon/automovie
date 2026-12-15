import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_OARS_AFT } from "./BOAT_OARS_AFT";
import { BOAT_OARS_HEIGHT } from "./BOAT_OARS_HEIGHT";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";
import { BOAT_RECIPE_ROWBOAT } from "./BOAT_RECIPE_ROWBOAT";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { buildBoatOars } from "./buildBoatOars";
import { thwartBoatHull } from "./thwartBoatHull";

/**
 * Fit a rowboat's rowing and forward thwarts, its stern seat and its oars.
 *
 * The rowing station's height comes from the oarlock geometry rather than
 * chair ergonomics; its rower's joints admit the working seat.
 */
export function outfitRowboatHull(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  { d, length, beam, gunwale, stern }: IBoatConstructionHull,
): void {
  const pivot: number = gunwale + BOAT_RECIPE_LOCK;
  const seat: number = pivot - BOAT_OARS_HEIGHT * beam;
  const aft: number = BOAT_OARS_AFT * beam;
  thwartBoatHull(
    builder,
    "thwart0",
    seat,
    aft,
    beam * BOAT_RECIPE_ESTIMATES.seats.rowing,
    -1,
    true,
  );
  thwartBoatHull(
    builder,
    "thwart1",
    seat,
    aft + BOAT_RECIPE_ROWBOAT.forward,
    beam * BOAT_RECIPE_ESTIMATES.seats.forward,
    -1,
  );
  thwartBoatHull(
    builder,
    "sternSeat",
    seat,
    -length / 2 + BOAT_RECIPE_ROWBOAT.stern,
    2 * stern,
    1,
  );
  buildBoatOars(builder, d);
}
