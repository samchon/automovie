import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../AutoMovieArchetypeBoat";
import type { AutoMovieArchetypeCanoe } from "../AutoMovieArchetypeCanoe";
import { BoatConstruction } from "./BoatConstruction";
import { BoatHull } from "./BoatHull";
import { BoatRecipe } from "./BoatRecipe";

/*
 * Tandem canoe.
 *
 * The bow points along +Z at the waterline. Both thwarts face forward for
 * paddlers and the hull is drawn from its selected layup.
 * Parameter params: The scene identity and this hull's accepted dimensions and
 * catalogue choices.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createCanoe(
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
  builder: Parameters<BoatConstruction.Outfit>[0],
  { d, beam, bottom }: BoatConstruction.IHull,
): void {
  const e: typeof AutoMovieArchetypeBoat.ESTIMATES = BoatRecipe.ESTIMATES;
  const seat: number = bottom + d.seatHeight!;
  BoatHull.thwart(
    builder,
    "thwart0",
    seat,
    BoatRecipe.CANOE.bow,
    beam * e.seats.canoeBow,
    1,
  );
  BoatHull.thwart(
    builder,
    "thwart1",
    seat,
    -BoatRecipe.CANOE.stern,
    beam * e.seats.canoeStern,
    1,
  );
}
