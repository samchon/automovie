import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { SEAT_REFERENCE } from "../../internal/seat-geometry/SEAT_REFERENCE";
import { SEAT_UNITS } from "../../internal/seat-geometry/SEAT_UNITS";
import { createSeat } from "../../internal/seat-geometry/createSeat";

/** Creates chairs, stools and shared seats with named body contacts. */
export namespace AutoMovieArchetypeSeat {
  /**
   * Creates a seat with the contacts supported by its chosen furniture kind.
   *
   * The origin is on the floor under the seat's centre. The `seat` frame is at
   * the top of the front edge and faces `+Z`. A bench, backless bench or sofa
   * has one contact its stated `places` share. For zero-based place `k` of `n`, use
   * `site("seat", (k + 0.5) / n)`. The sites run from the sitter's right to
   * left. A stool's contact uses the square around its round seat. Its stable
   * central site is `site("seat")`.
   *
   * @example
   *   const chair = AutoMovieArchetypeSeat.create(
   *     { location, kind: "dining", mass: 5 },
   *     31,
   *   );
   *   const built = compiler.model.compile(chair);
   *
   * @param params The kind and the mass of a place, the places of a bench or a
   *   sofa and any other size.
   * @param seed Decides nothing here, since no size is drawn. An environment may
   *   supply it.
   * @returns The model declaration for compiler.model.
   */
  export function create(
    params: AutoMovieArchetypeSeat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSeat.Affordance,
    AutoMovieArchetypeSeat.Dimension
  > {
    return createSeat(params, seed);
  }

  /**
   * The kinds of seat, each selecting its geometry, sizes and seat contacts:
   *
   * - `dining`: a dining chair.
   * - `office`: an office chair.
   * - `armchair`: an armchair.
   * - `stool`: a stool.
   * - `barStool`: a bar stool.
   * - `bench`: a bench with a back support.
   * - `backlessBench`: a bench with no back, sat on from either long side.
   * - `sofa`: a sofa.
   */
  export type Kind =
    | "dining"
    | "office"
    | "armchair"
    | "stool"
    | "barStool"
    | "bench"
    | "backlessBench"
    | "sofa";

  /** Lists the kinds accepted by the factory at runtime. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    dining: true,
    office: true,
    armchair: true,
    stool: true,
    barStool: true,
    bench: true,
    backlessBench: true,
    sofa: true,
  });

  /**
   * The affordance ids:
   *
   * - `seat`: where a person sits; every kind.
   * - `back`: the backrest's front face, leaned on; kinds with a back (every
   *   kind but the stools and the backless bench).
   * - `grip`: the top of the backrest, taken from behind to pull the seat out or
   *   to steady oneself; kinds with a back.
   * - `leftArm`, `rightArm`: the armrest pads, on the sitter's left (`+X`) and
   *   right; the office chair, the armchair and the sofa.
   * - `footrest`: the bar a bar stool's sitter puts the feet on.
   * - `leftFootrest`, `rightFootrest`: each half of that bar, on the sitter's
   *   left (`+X`) and right, the one each foot rests on; the bar stool's seat
   *   names them as its footrests.
   * - `lie`: the whole sitting surface as a place to lie; the benches and the
   *   sofa.
   * - `swivel`: an office chair's joint (a `hinge` about `+Y` through the
   *   column) with 180 degrees of yaw each way and no stop where the ends meet;
   *   it carries the seat, arms and arm posts, and the back through `recline`,
   *   while the column and the five-star base stay fixed.
   * - `recline`: an office chair's backrest hinge along `-X` on the pin at the
   *   rear of the seat, riding `swivel`; its travel leans the back backward by
   *   up to `recline`, 25 degrees until stated, and carries the back.
   * - `leftCornerSeat`, `rightCornerSeat`: on the sofa and armchair, seats at
   *   the left (`+X`) and right (`-X`) ends between arm and back, facing
   *   diagonally out of the corner.
   * - `backTopDrape`: on the sofa and armchair, the top face of the back, `+Y`
   *   up, where an arm lies.
   * - `frontLeftLift`, `frontRightLift`, `rearLeftLift`, `rearRightLift`: hook
   *   grips near the corners, `+Y` down, to carry the seat between people, left
   *   `+X`, front `+Z`. A bench is taken by the slab's side edges, an armchair
   *   by its front and rear edges, and a sofa with a `footHeight` by the boards
   *   under its front and rear. A sofa flat on the floor has none, as no hand
   *   gets under it: state a `footHeight` for a sofa that is carried. The other
   *   kinds have none because one person moves them: a dining chair by its back
   *   `grip` and the front edge of its `seat`, a stool and a bar stool by the
   *   edges of the `seat`, and an office chair by rolling it, pushed at the
   *   back.
   */
  export type Affordance =
    | "frontLeftLift"
    | "frontRightLift"
    | "rearLeftLift"
    | "rearRightLift"
    | "seat"
    | "back"
    | "grip"
    | "leftArm"
    | "rightArm"
    | "footrest"
    | "leftFootrest"
    | "rightFootrest"
    | "lie"
    | "swivel"
    | "recline"
    | "leftCornerSeat"
    | "rightCornerSeat"
    | "backTopDrape";

  /**
   * The sizes an author states, metres unless stated:
   *
   * - `seatHeight`: the sitting surface above the floor.
   * - `seatDepth`: the sitting surface from its front edge to the back; a round
   *   stool has none, its depth being its diameter.
   * - `seatWidth`: the sitting surface's width per place; a stool's diameter, so
   *   the `seat` contact of a stool is the square about its disc.
   * - `backHeight`: the top of the backrest above the sitting surface.
   * - `armHeight`: the armrest pads above the sitting surface.
   * - `footrestDrop`: a bar stool's footrest below the sitting surface.
   * - `footHeight`: a sofa's lower edge above the floor when it stands on feet,
   *   at least `handRoom`; absent, it stands flat on the floor.
   * - `slab`: the seat's thickness, `panel` a back's and the walls of a sofa's
   *   hollow plinth.
   * - `leg`: a leg's or a foot's diameter.
   * - `arm`, `armLength`: an armrest's width and its length from the back, 0.7 of
   *   the seat's depth until stated.
   * - `footrest`: the diameter of a bar stool's footrest.
   * - `lip`, `board`: how far the edge boards of a sofa on feet hang below its
   *   plinth, and their thickness, which a lifting hand wraps.
   * - `handRoom`: the room a lifting hand needs under that edge.
   * - `base`, `hub`: how far an office chair's star base reaches from its column,
   *   and the height its spokes start at.
   * - `column`, `spoke`, `post`, `tube`: the diameters of the column, a spoke and
   *   an arm's post, and the wall of every steel tube.
   * - `caster`, `casterWidth`: a caster's diameter and width.
   * - `recline`: how far an office chair's back leans, degrees.
   * - `gripInset`, `gripOffset`: a lifting hand in from the edge it takes, and its
   *   middle in from the corner.
   * - `cornerGap`: how much narrower a corner seat is than the square it fits in.
   * - `mass`: kilograms per place.
   */
  export type AuthoredDimension =
    | "seatHeight"
    | "seatDepth"
    | "seatWidth"
    | "backHeight"
    | "armHeight"
    | "footrestDrop"
    | "footHeight"
    | "slab"
    | "panel"
    | "leg"
    | "arm"
    | "armLength"
    | "footrest"
    | "lip"
    | "board"
    | "handRoom"
    | "base"
    | "hub"
    | "column"
    | "spoke"
    | "caster"
    | "casterWidth"
    | "post"
    | "tube"
    | "recline"
    | "gripInset"
    | "gripOffset"
    | "cornerGap"
    | "mass";

  /**
   * Every dimension: the author's, and what the compiler measures on a sofa or
   * armchair, the side of the square between arm and back, `cornerSpan`, and of
   * the largest square turned to face out of that corner, `cornerSide`. A bench
   * and a sofa also count their `places`.
   */
  export type Dimension = AuthoredDimension | "places" | "cornerSpan" | "cornerSide";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SEAT_UNITS;

  /** Selects a seat and any fixed dimensions for that kind. */
  export type IParams = (ISingleParams | ISharedSeatParams) & { readonly location?: IAutoMovieCompilerLocation };

  /** A seat for one. */
  export interface ISingleParams extends ISharedParams {
    /** Any one-place furniture kind: every kind but a bench or sofa. */
    kind: Exclude<Kind, "bench" | "backlessBench" | "sofa">;

    /** Never present: only a bench or a sofa seats several. */
    places?: never;
  }

  /** A bench or sofa with its count of places. */
  export interface ISharedSeatParams extends ISharedParams {
    /** A bench or sofa, whose one shared contact seats several. */
    kind: "bench" | "backlessBench" | "sofa";

    /**
     * How many sit side by side.
     *
     * @type uint32
     * @minimum 1
     */
    places: number;
  }

  /** The sizes each kind has until its author states others. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = SEAT_REFERENCE;

  /**
   * The parameters every seat shares: its kind and id, and an
   * override for any of its dimensions, in that dimension's unit. A size only
   * another kind has is reported, and each one left out is its reference.
   */
  interface ISharedParams extends Partial<Record<AuthoredDimension, number>> {
    /** Which seat, which sets its contacts and sizes. */
    kind: Kind;

    /** The empty seat's mass for each of its places, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `seat` when absent. */
    id?: string;

    /**
     * A breakaway seat's scene-specific fracture calibration, in joules: a hit
     * at or above it breaks each leg, the back, the arms and a bar stool's
     * footrest off as their own fragments, with the contacts on them, and the
     * seat stays. Finite and positive; only a
     * kind standing on legs breaks, not an office chair or a sofa. Absent, the
     * seat does not break.
     *
     * @exclusiveMinimum 0
     */
    fractureEnergy?: number;
  }
}
