import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { BoatConstruction } from "../internal/watercraft-geometry/BoatConstruction";
import { BoatHull } from "../internal/watercraft-geometry/BoatHull";
import { BoatRecipe } from "../internal/watercraft-geometry/BoatRecipe";

/** Public operations for Auto Movie Archetype Canoe. */
export namespace AutoMovieArchetypeCanoe {
  /**
   * Build a tandem canoe with two fixed seats facing the bow.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`.
   * `thwart0` is the bow seat and `thwart1` is the stern seat. The selected
   * hull and layup determine the catalogue dimensions and mass. The seats share
   * the selected height above the hull bottom.
   *
   * @param params Optional subject ID, seat height in metres, hull and layup.
   * @param seed Chooses omitted catalogue entries and draws omitted dimensions.
   *   Omit it to use the first available entries and band midpoints.
   * @returns The canoe with fixed seats, floor, gunwale and end contacts.
   * @throws {AutoMovieArchetypeRefusal} For an unknown catalogue choice, a
   *   layup absent from that hull, or a fixed seat height outside its band.
   */
  export function create(
    params: AutoMovieArchetypeCanoe.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCanoe.Affordance,
    AutoMovieArchetypeCanoe.Dimension
  > {
    return BoatConstruction("canoe", params, seed, outfit);
  }

  /**
   * The read canoe hulls, each picked whole: `prospector16`, the Prospector 16,
   * `discovery169`, the Discovery 169, `spiritII`, the Spirit II, and
   * `minnesotaII`, the Minnesota II.
   */
  export type Model =
    | "prospector16"
    | "discovery169"
    | "spiritII"
    | "minnesotaII";

  /**
   * Shared boat dimension keys. The canoe records beam, depth, end height,
   * length, and seat height in metres, and mass in kilograms.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `floor`, `gunwale`, and the bow and stern seats `thwart0` and `thwart1`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /** Canoe catalogue choices, scene ID, and optional seat height in metres. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBoat.IParams,
    "id" | "seatHeight"
  > {
    /** Catalogue hull. Defaults to the first hull when no seed is given. */
    model?: Model;
    /**
     * Layup available on the selected hull, defaulting to its first when
     * unseeded.
     */
    layup?: AutoMovieArchetypeBoat.Layup;
  }
}

/*
 * Record this hull's fixed seats.
 */
function outfit(
  builder: Parameters<BoatConstruction.Outfit>[0],
  { d, beam, bottom }: BoatConstruction.IHull,
): void {
  const seat: number = bottom + d.seatHeight!;
  BoatHull.thwart(
    builder,
    "thwart0",
    seat,
    BoatRecipe.CANOE.bow,
    beam * BoatRecipe.ESTIMATES.seats.canoeBow,
    1,
  );
  BoatHull.thwart(
    builder,
    "thwart1",
    seat,
    -BoatRecipe.CANOE.stern,
    beam * BoatRecipe.ESTIMATES.seats.canoeStern,
    1,
  );
}
