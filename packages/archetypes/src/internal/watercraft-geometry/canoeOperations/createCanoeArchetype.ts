import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { BoatConstruction, type Outfit, type IHull } from "../BoatConstruction";
import { thwart } from "../BoatHull";
import { CANOE, ESTIMATES } from "../BoatRecipe";
import { AutoMovieArchetypeCanoe } from "../../../vehicles/AutoMovieArchetypeCanoe";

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

/*
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<Outfit>[0],
  { d, beam, bottom }: IHull,
): void {
  const seat: number = bottom + d.seatHeight!;
  thwart(
    builder,
    "thwart0",
    seat,
    CANOE.bow,
    beam * ESTIMATES.seats.canoeBow,
    1,
  );
  thwart(
    builder,
    "thwart1",
    seat,
    -CANOE.stern,
    beam * ESTIMATES.seats.canoeStern,
    1,
  );
}
