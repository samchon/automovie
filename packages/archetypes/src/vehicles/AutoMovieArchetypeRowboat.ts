import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { BoatConstruction } from "../internal/watercraft-geometry/BoatConstruction";
import { BoatHull } from "../internal/watercraft-geometry/BoatHull";
import { BoatOars } from "../internal/watercraft-geometry/BoatOars";
import { BoatRecipe } from "../internal/watercraft-geometry/BoatRecipe";

/** Public operations for Auto Movie Archetype Rowboat. */
export namespace AutoMovieArchetypeRowboat {
  /**
   * Fixed-seat rowboat.
   *
   * The hull floats at its waterline with its bow along +Z. The rowing thwart
   * faces aft and its paired oars sit in articulated locks.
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
    params: AutoMovieArchetypeRowboat.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRowboat.Affordance,
    AutoMovieArchetypeRowboat.Dimension
  > {
    return BoatConstruction("rowboat", params, seed, outfit);
  }

  /**
   * The read rowboat hulls, each picked whole: `thamesSkiff`, a Thames skiff,
   * `whitehallSkiff`, a Whitehall skiff, and `whitehall17`, the Glen-L 17 ft
   * Whitehall.
   */
  export type Model = "thamesSkiff" | "whitehallSkiff" | "whitehall17";

  /**
   * The boat construction's dimension set, which the rowing ride reads. This
   * producer records beam, bladeLength, bladeWidth, depth, draft, length,
   * mass.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`, which the rowing ride reads. This
   * producer builds `bow`, `stern`, `floor`, `gunwale`, `thwart0`, `thwart1`,
   * `sternSeat`, and each side's `leftOarlock`, `leftOar` and `leftHandle` and
   * `rightOarlock`, `rightOar` and `rightHandle`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBoat.IParams,
    "id" | "draft"
  > {
    /** A model from this form's catalogue. */
    model?: Model;
  }
}

/*
 * Record this hull's fixed seats and articulated rowing station.
 */
function outfit(
  builder: Parameters<BoatConstruction.Outfit>[0],
  { d, length, beam, gunwale, stern }: BoatConstruction.IHull,
): void {
  const span: number = beam;
  const pivot: number = gunwale + BoatRecipe.LOCK;
  const seat: number = pivot - BoatOars.HEIGHT * span;
  const aft: number = BoatOars.AFT * span;
  // The rowing station's height comes from the oarlock geometry rather
  // than chair ergonomics. Its rower's joints admit the working seat.
  BoatHull.thwart(
    builder,
    "thwart0",
    seat,
    aft,
    beam * BoatRecipe.ESTIMATES.seats.rowing,
    -1,
    true,
  );
  BoatHull.thwart(
    builder,
    "thwart1",
    seat,
    aft + BoatRecipe.ROWBOAT.forward,
    beam * BoatRecipe.ESTIMATES.seats.forward,
    -1,
  );
  BoatHull.thwart(
    builder,
    "sternSeat",
    seat,
    -length / 2 + BoatRecipe.ROWBOAT.stern,
    2 * stern,
    1,
  );
  BoatOars.build(builder, d);
}
