import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { BoatConstruction, type Outfit, type IHull } from "../BoatConstruction";
import { thwart } from "../BoatHull";
import * as BoatOars from "../BoatOars";
import * as BoatRecipe from "../BoatRecipe";
import { AutoMovieArchetypeRowboat } from "../../../vehicles/AutoMovieArchetypeRowboat";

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

/*
 * Record this hull's fixed seats and articulated rowing station.
 */
function outfit(
  builder: Parameters<Outfit>[0],
  { d, length, beam, gunwale, stern }: IHull,
): void {
  const span: number = beam;
  const pivot: number = gunwale + BoatRecipe.LOCK;
  const seat: number = pivot - BoatOars.HEIGHT * span;
  const aft: number = BoatOars.AFT * span;
  // The rowing station's height comes from the oarlock geometry rather
  // than chair ergonomics. Its rower's joints admit the working seat.
  thwart(
    builder,
    "thwart0",
    seat,
    aft,
    beam * BoatRecipe.ESTIMATES.seats.rowing,
    -1,
    true,
  );
  thwart(
    builder,
    "thwart1",
    seat,
    aft + BoatRecipe.ROWBOAT.forward,
    beam * BoatRecipe.ESTIMATES.seats.forward,
    -1,
  );
  thwart(
    builder,
    "sternSeat",
    seat,
    -length / 2 + BoatRecipe.ROWBOAT.stern,
    2 * stern,
    1,
  );
  BoatOars.build(builder, d);
}
