import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_THWART } from "./BOAT_RECIPE_THWART";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";
import { thwartBoatHull } from "./thwartBoatHull";

/**
 * Fit a pulling boat's thwarts, evenly spaced about amidships below the
 * gunwale, each facing aft.
 */
export function outfitLaunchHull(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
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
  thwarts.slice(0, BOAT_RECIPE_LAUNCH.thwarts).forEach((id, k) =>
    thwartBoatHull(
      builder,
      id,
      seat,
      (k - (BOAT_RECIPE_LAUNCH.thwarts - 1) / 2) * BOAT_RECIPE_LAUNCH.room -
        BOAT_RECIPE_THWART / 2,
      beam * BOAT_RECIPE_ESTIMATES.seats.launch,
      -1,
    ),
  );
}
