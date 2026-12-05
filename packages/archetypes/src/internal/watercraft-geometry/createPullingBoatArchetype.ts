import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BoatConstruction } from "./BoatConstruction";
import type { BoatConstructionOutfit } from "./BoatConstructionOutfit";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { thwartBoatHull } from "./thwartBoatHull";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_THWART } from "./BOAT_RECIPE_THWART";
import { AutoMovieArchetypePullingBoat } from "../../vehicles/AutoMovieArchetypePullingBoat";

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

/**
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<BoatConstructionOutfit>[0],
  { beam, gunwale }: IBoatConstructionHull,
): void {
  const seat: number = gunwale - BOAT_RECIPE_LAUNCH.below;
  const thwarts: readonly AutoMovieArchetypeBoat.Affordance[] = [
    "thwart0",
    "thwart1",
    "thwart2",
    "thwart3",
    "thwart4",
  ];
  for (let k: number = 0; k < BOAT_RECIPE_LAUNCH.thwarts; k++)
    thwartBoatHull(
      builder,
      thwarts[k]!,
      seat,
      (k - (BOAT_RECIPE_LAUNCH.thwarts - 1) / 2) * BOAT_RECIPE_LAUNCH.room -
        BOAT_RECIPE_THWART / 2,
      beam * BOAT_RECIPE_ESTIMATES.seats.launch,
      -1,
    );
}
