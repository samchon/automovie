import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../AutoMovieArchetypeBoat";
import type { AutoMovieArchetypePullingBoat } from "../AutoMovieArchetypePullingBoat";
import { BoatConstruction } from "./BoatConstruction";
import { BoatHull } from "./BoatHull";
import { BoatRecipe } from "./BoatRecipe";

/*
 * Pulling boat.
 *
 * A launch hull with five fixed thwarts facing aft. The waterline origin and
 * bow along +Z define its boarding and crew frame.
 * Parameter params: The scene identity and this hull's accepted dimensions and
 * catalogue choices.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createPullingBoat(
  params: AutoMovieArchetypePullingBoat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePullingBoat.Affordance,
  AutoMovieArchetypePullingBoat.Dimension
> {
  return BoatConstruction("launch", params, seed, outfit);
}

/*
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<BoatConstruction.Outfit>[0],
  { beam, gunwale }: BoatConstruction.IHull,
): void {
  const e: typeof AutoMovieArchetypeBoat.ESTIMATES = BoatRecipe.ESTIMATES;
  const seat: number = gunwale - BoatRecipe.LAUNCH.below;
  const thwarts: readonly AutoMovieArchetypeBoat.Affordance[] = [
    "thwart0",
    "thwart1",
    "thwart2",
    "thwart3",
    "thwart4",
  ];
  for (let k: number = 0; k < BoatRecipe.LAUNCH.thwarts; k++)
    BoatHull.thwart(
      builder,
      thwarts[k]!,
      seat,
      (k - (BoatRecipe.LAUNCH.thwarts - 1) / 2) * BoatRecipe.LAUNCH.room -
        BoatRecipe.THWART / 2,
      beam * e.seats.launch,
      -1,
    );
}
