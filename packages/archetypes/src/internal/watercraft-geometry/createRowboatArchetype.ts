import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { BoatConstruction } from "./BoatConstruction";
import type { BoatConstructionOutfit } from "./BoatConstructionOutfit";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { thwartBoatHull } from "./thwartBoatHull";
import { BOAT_OARS_AFT } from "./BOAT_OARS_AFT";
import { BOAT_OARS_HEIGHT } from "./BOAT_OARS_HEIGHT";
import { buildBoatOars } from "./buildBoatOars";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";
import { BOAT_RECIPE_ROWBOAT } from "./BOAT_RECIPE_ROWBOAT";
import { AutoMovieArchetypeRowboat } from "../../vehicles/AutoMovieArchetypeRowboat";

/** Fixed-seat rowboat. */
export function createRowboatArchetype(
  params: AutoMovieArchetypeRowboat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRowboat.Affordance,
  AutoMovieArchetypeRowboat.Dimension
> {
  return BoatConstruction("rowboat", params, seed, outfit);
}

/**
 * Record this hull's fixed seats and articulated rowing station.
 */
function outfit(
  builder: Parameters<BoatConstructionOutfit>[0],
  { d, length, beam, gunwale, stern }: IBoatConstructionHull,
): void {
  const span: number = beam;
  const pivot: number = gunwale + BOAT_RECIPE_LOCK;
  const seat: number = pivot - BOAT_OARS_HEIGHT * span;
  const aft: number = BOAT_OARS_AFT * span;
  // The rowing station's height comes from the oarlock geometry rather
  // than chair ergonomics. Its rower's joints admit the working seat.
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
