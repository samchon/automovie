import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { SEAT_BANDS } from "./constants/SEAT_BANDS";
import { createSeat } from "./internal/createSeat";

/** Creates chairs, stools and shared seats with named body contacts. */
export namespace AutoMovieArchetypeSeat {
  /**
   * Creates a seat with the contacts supported by its chosen furniture kind.
   *
   * The origin is on the floor under the seat's centre. The `seat` frame is at
   * the top of the front edge and faces `+Z`. A bench or sofa has one shared
   * contact that defaults to two places. For zero-based place `k` of `n`, use
   * `site("seat", (k + 0.5) / n)`. The sites run from the sitter's right to
   * left. A stool's contact uses the square around its round seat. Its stable
   * central site is `site("seat")`.
   *
   * @example
   *   const chair = AutoMovieArchetypeSeat.create({ kind: "dining" }, 31);
   *   const seat = chair.affordance("seat");
   *
   * @param params The required kind, optional scene ID and places, and fixed
   *   dimensions in their band units.
   * @param seed Finite numeric seed for omitted dimension draws. Omit it to use
   *   each applicable band's midpoint.
   * @returns A generated seat with its local contact frames.
   * @throws {AutoMovieArchetypeRefusal} For an invalid place count or a fixed
   *   dimension unsupported by the kind or band.
   */
  export function create(
    params: AutoMovieArchetypeSeat.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSeat.Affordance,
    AutoMovieArchetypeSeat.Dimension
  > {
    return createSeat(params, seed);
  }

  /**
   * The kinds of seat, each selecting its geometry, dimension bands and seat
   * contacts:
   *
   * - `dining`: a dining chair.
   * - `office`: an office chair.
   * - `armchair`: an armchair.
   * - `stool`: a stool.
   * - `barStool`: a bar stool.
   * - `bench`: a bench.
   * - `sofa`: a sofa.
   */
  export type Kind =
    | "dining"
    | "office"
    | "armchair"
    | "stool"
    | "barStool"
    | "bench"
    | "sofa";

  /** Lists the kinds accepted by the factory at runtime. */
  export const KINDS: readonly AutoMovieArchetypeSeat.Kind[] = [
    "dining",
    "office",
    "armchair",
    "stool",
    "barStool",
    "bench",
    "sofa",
  ];

  /**
   * The affordance ids:
   *
   * - `seat`: where a person sits; every kind.
   * - `back`: the backrest's front face, leaned on; kinds with a back.
   * - `grip`: the top of the backrest, taken from behind to pull the seat out or
   *   to steady oneself; kinds with a back.
   * - `leftArm`, `rightArm`: the armrest pads, on the sitter's left (`+X`) and
   *   right; the office chair, the armchair and the sofa.
   * - `footrest`: the bar a bar stool's sitter puts the feet on.
   * - `leftFootrest`, `rightFootrest`: each half of that bar, on the sitter's
   *   left (`+X`) and right, the one each foot rests on; the bar stool's seat
   *   names them as its footrests.
   * - `lie`: the whole sitting surface as a place to lie; the bench and the sofa.
   */
  export type Affordance =
    | "seat"
    | "back"
    | "grip"
    | "leftArm"
    | "rightArm"
    | "footrest"
    | "leftFootrest"
    | "rightFootrest"
    | "lie";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatHeight`: the sitting surface above the floor.
   * - `seatDepth`: the sitting surface from its front edge to the back; a round
   *   stool has none, its depth being its diameter.
   * - `seatWidth`: the sitting surface's width per place; a stool's diameter, so
   *   the `seat` contact of a stool is the square about its disc.
   * - `backHeight`: the top of the backrest above the sitting surface.
   * - `armHeight`: the armrest pads above the sitting surface.
   * - `footrestDrop`: a bar stool's footrest below the sitting surface.
   * - `mass`: kilograms per place.
   */
  export type Dimension =
    | "seatHeight"
    | "seatDepth"
    | "seatWidth"
    | "backHeight"
    | "armHeight"
    | "footrestDrop"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeSeat.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    seatHeight: "m",
    seatDepth: "m",
    seatWidth: "m",
    backHeight: "m",
    armHeight: "m",
    footrestDrop: "m",
    mass: "kg",
  };

  /** Selects a seat and any fixed dimensions for that kind. */
  export type IParams = ISingleParams | ISharedSeatParams;

  /** A one-place seat; `places` can only be 1. */
  export interface ISingleParams extends ISharedParams {
    /** Any one-place furniture kind: every kind but a bench or sofa. */
    kind: Exclude<Kind, "bench" | "sofa">;

    /** The one place it seats; 1 when absent. */
    places?: 1;
  }

  /** A bench or sofa with one to four places. */
  export interface ISharedSeatParams extends ISharedParams {
    /** A bench or sofa, whose one shared contact seats several. */
    kind: "bench" | "sofa";
  }

  /** The applicable dimension bands and sources for each kind. */
  export const BANDS: typeof SEAT_BANDS = SEAT_BANDS;

  /**
   * The parameters every seat shares: its kind, id and place count, and an
   * override for any of its dimensions, in that dimension's unit. An override
   * out of its band is refused, and each dimension left out is drawn from the
   * seed.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    /** Which seat, which sets its contacts and dimension bands. */
    kind: Kind;

    /** The model's id, unique in a scene; `seat` when absent. */
    id?: string;

    /**
     * How many sit side by side on a bench or a sofa, 1 to 4; 2 when absent.
     * Other kinds seat one.
     */
    places?: number;
  }
}
