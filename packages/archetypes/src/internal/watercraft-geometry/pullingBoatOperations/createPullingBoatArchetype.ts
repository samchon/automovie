import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBoat } from "../../../vehicles/AutoMovieArchetypeBoat";
import { BoatConstruction, type Outfit, type IHull } from "../BoatConstruction";
import { thwart } from "../BoatHull";
import * as BoatRecipe from "../BoatRecipe";
import { AutoMovieArchetypePullingBoat } from "../../../vehicles/AutoMovieArchetypePullingBoat";

/** Pulling boat. */
export function createPullingBoatArchetype(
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
  builder: Parameters<Outfit>[0],
  { beam, gunwale }: IHull,
): void {
  const seat: number = gunwale - BoatRecipe.LAUNCH.below;
  const thwarts: readonly AutoMovieArchetypeBoat.Affordance[] = [
    "thwart0",
    "thwart1",
    "thwart2",
    "thwart3",
    "thwart4",
  ];
  for (let k: number = 0; k < BoatRecipe.LAUNCH.thwarts; k++)
    thwart(
      builder,
      thwarts[k]!,
      seat,
      (k - (BoatRecipe.LAUNCH.thwarts - 1) / 2) * BoatRecipe.LAUNCH.room -
        BoatRecipe.THWART / 2,
      beam * BoatRecipe.ESTIMATES.seats.launch,
      -1,
    );
}
