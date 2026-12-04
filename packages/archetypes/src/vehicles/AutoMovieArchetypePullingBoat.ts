import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { BoatConstruction } from "../internal/watercraft-geometry/BoatConstruction";
import { BoatHull } from "../internal/watercraft-geometry/BoatHull";
import { BoatRecipe } from "../internal/watercraft-geometry/BoatRecipe";

/** Public operations for Auto Movie Archetype Pulling Boat. */
export namespace AutoMovieArchetypePullingBoat {
  /**
   * Pulling boat.
   *
   * A launch hull with five fixed thwarts facing aft. The waterline origin and
   * bow along +Z define its boarding and crew frame.
   *
   * @param params The scene identity and this hull's accepted dimensions and
   *   catalogue choices.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypePullingBoat.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePullingBoat.Affordance,
    AutoMovieArchetypePullingBoat.Dimension
  > {
    return BoatConstruction("launch", params, seed, outfit);
  }

  /**
   * The boat construction's dimension set, which the rowing ride reads. This
   * producer records beam, depth, length, mass.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `floor`, `gunwale` and the five thwarts `thwart0` to `thwart4`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /** The model's scene id and overrides of the length, beam, depth and mass. */
  export type IParams = Pick<
    AutoMovieArchetypeBoat.IParams,
    "id" | "length" | "beam" | "depth" | "mass"
  >;
}

/*
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<BoatConstruction.Outfit>[0],
  { beam, gunwale }: BoatConstruction.IHull,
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
    BoatHull.thwart(
      builder,
      thwarts[k]!,
      seat,
      (k - (BoatRecipe.LAUNCH.thwarts - 1) / 2) * BoatRecipe.LAUNCH.room -
        BoatRecipe.THWART / 2,
      beam * BoatRecipe.ESTIMATES.seats.launch,
      -1,
    );
}
