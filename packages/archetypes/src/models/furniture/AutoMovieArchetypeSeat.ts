import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareSeatedPart } from "../../internal/part-templates/furniture/declareSeatedPart";
import { SEAT_COLORS } from "../../internal/seat-geometry/SEAT_COLORS";
import { SEAT_FORMS } from "../../internal/seat-geometry/SEAT_FORMS";
import { SEAT_REFERENCE } from "../../internal/seat-geometry/SEAT_REFERENCE";
import { SEAT_UNITS } from "../../internal/seat-geometry/SEAT_UNITS";
import { createSeat } from "../../internal/seat-geometry/createSeat";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Creates chairs, stools and shared seats with named body contacts. */
export namespace AutoMovieArchetypeSeat {
  /**
   * Creates a seat with the contacts supported by its chosen furniture kind.
   * Use `detail: "high"` for a turned stool rim or eased pan, back and arms.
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
   * @example
   *   // A dining chair with side panels has no name here, so its parts are stated.
   *   const wing = AutoMovieArchetypeSeat.create({
   *     location,
   *     form: { ...AutoMovieArchetypeSeat.FORMS.dining, name: "wing chair", arms: "panels" },
   *     ...AutoMovieArchetypeSeat.REFERENCE.armchair,
   *     mass: 14,
   *   });
   *
   * @param params The kind or the parts, the mass of a place, the places of a
   *   shared seat and any other size.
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

  /** The parts of each named kind, to state another seat from. */
  export const FORMS: Readonly<Record<Kind, IForm>> = SEAT_FORMS;

  /**
   * The parts a seat has. Its sizes, limits, contacts and joints follow from
   * them, whether or not the seat has a name among the kinds.
   */
  export type IForm = IPartsOnLegs | IPartsOnColumn | IPartsOnPlinth;

  /** A seat on four legs. */
  export interface IPartsOnLegs extends IParts {
    /** Four legs, in the corners of a square pan or inside the rim of a round one. */
    base: "legs";

    /** Whether a bar for the feet joins the two front legs. */
    footrest: boolean;
  }

  /** A seat that swivels on a column under the middle of its pan. */
  export interface IPartsOnColumn extends IParts {
    /** A column on a star base with a caster under the end of each spoke. */
    base: "column";

    /**
     * How many spokes the star has; five keep a turned sitter from tipping.
     *
     * @type uint32
     * @minimum 1
     */
    spokes: number;

    /** Never: the bar joins two legs. */
    footrest: false;
  }

  /** A seat on a box under its whole pan. */
  export interface IPartsOnPlinth extends IParts {
    /** A hollow box, flat on the floor or, with a `footHeight`, on four feet. */
    base: "plinth";

    /** Never: the bar joins two legs. */
    footrest: false;
  }

  /**
   * The affordance ids. Which a seat has follows from its parts; the kinds named
   * here are those that have the part:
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
   * - `top`: the whole sitting surface as a place to lie; the benches and the
   *   sofa.
   * - `swivel`: an office chair's joint (a `hinge` about `+Y` through the
   *   column) that turns without a stop;
   *   it carries the seat, arms and arm posts, and the back through `recline`,
   *   while the column and the star base stay fixed.
   * - `recline`: an office chair's backrest hinge along `-X` on the pin at the
   *   rear of the seat, riding `swivel`; its travel leans the back backward by
   *   up to `recline`, 25 degrees until stated, and carries the back.
   * - `leftCornerSeat`, `rightCornerSeat`: on the sofa and armchair, seats at
   *   the left (`+X`) and right (`-X`) ends between arm and back, facing
   *   diagonally out of the corner.
   * - `backTopDrape`: on the sofa and armchair, the top face of the back, `+Y`
   *   up, where an arm lies.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: hook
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
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "seat"
    | "back"
    | "grip"
    | "leftArm"
    | "rightArm"
    | "footrest"
    | "leftFootrest"
    | "rightFootrest"
    | "top"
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

  interface IParts {
    /** What the seat is called. */
    name: string;

    /** The pan's outline; a round one is as deep as it is wide. */
    pan: "square" | "round";

    /** Whether it has a back, and whether that leans on a pin. */
    back: "none" | "fixed" | "reclining";

    /** Armrests on posts over the pan, or side panels down to the lower edge. */
    arms: "none" | "posts" | "panels";

    /** Whether cloth covers the pan, the back and the panels. */
    upholstered: boolean;

    /** Whether several sit on it side by side, which also gives room to lie. */
    shared: boolean;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SEAT_UNITS;

  /**
   * What has a color of its own:
   *
   * - `wood`: the legs and feet, and a pan and a back without cloth.
   * - `cloth`: a covered pan and back, the side panels and a plinth.
   * - `metal`: a column with its base and casters, posts with their armrests, a
   *   reclining back's pin and a footrest.
   */
  export type Colored = "wood" | "cloth" | "metal";

  /** The authored colors of a seat whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SEAT_COLORS;

  /** Selects a seat and any fixed dimensions for that kind. */
  export type IParams = (ISingleParams | ISharedSeatParams | IFormedParams) & { readonly location?: IAutoMovieCompilerLocation };

  /** A seat for one. */
  export interface ISingleParams extends ISharedParams {
    /** Any one-place furniture kind: every kind but a bench or sofa. */
    kind: Exclude<Kind, "bench" | "backlessBench" | "sofa">;

    /** Never present: the kind states the parts. */
    form?: never;

    /** Never present: only a bench or a sofa seats several. */
    places?: never;
  }

  /** A bench or sofa with its count of places. */
  export interface ISharedSeatParams extends ISharedParams {
    /** A bench or sofa, whose one shared contact seats several. */
    kind: "bench" | "backlessBench" | "sofa";

    /** Never present: the kind states the parts. */
    form?: never;

    /**
     * How many sit side by side.
     *
     * @type uint32
     * @minimum 1
     */
    places: number;
  }

  /**
   * A seat by its own parts. It has no reference sizes, so each size its parts
   * need is stated, or taken from {@link REFERENCE} by its author.
   */
  export interface IFormedParams extends ISharedParams {
    /** Never present: the parts are stated instead. */
    kind?: never;

    /** The parts the seat has. */
    form: IForm;

    /**
     * How many sit side by side on a shared seat.
     *
     * @type uint32
     * @minimum 1
     */
    places?: number;
  }

  /** The sizes each kind has until its author states others. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension | "places", number>>>>
  > = {
    dining: { ...SEAT_REFERENCE.dining, mass: 5 },
    office: { ...SEAT_REFERENCE.office, mass: 15 },
    armchair: { ...SEAT_REFERENCE.armchair, mass: 20 },
    stool: { ...SEAT_REFERENCE.stool, mass: 3 },
    barStool: { ...SEAT_REFERENCE.barStool, mass: 6, footrestDrop: 0.45 },
    bench: { ...SEAT_REFERENCE.bench, places: 2, mass: 9 },
    backlessBench: { ...SEAT_REFERENCE.backlessBench, places: 2, mass: 9 },
    sofa: { ...SEAT_REFERENCE.sofa, places: 2, mass: 20 },
  };

  /**
   * The parameters every seat shares: its id, and an override for any of its
   * dimensions, in that dimension's unit. A size of a part the seat does not
   * have is reported, and each one a named kind leaves out is its reference.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<AuthoredDimension, number>> {
    /** The empty seat's mass for each of its places, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `seat` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** How the pan gives under a sitter, as measured; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * What a seat part is made to: its kind or its own parts, and any size over those of
   * {@link REFERENCE}. A `footHeight` stands a plinth on four feet.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<Exclude<AuthoredDimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>
      >
    > {
    /** Furniture kind. Default `dining`. */
    readonly kind?: Kind;

    /**
     * The parts of a seat without a name, in place of `kind`. Its open sizes are those of the kind
     * that stands as it does.
     */
    readonly form?: Readonly<IForm>;

    /** How many sit side by side on a shared seat. Default 2. */
    readonly places?: number;

    /** Mass of the empty seat for each of its places, kilograms. */
    readonly mass?: number;

    /** How the pan gives under a sitter, as measured; rigid when absent. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a seat as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under the middle of the pan.
   *
   * @example
   *   const chair = AutoMovieArchetypeSeat.part({ kind: "office", seatHeight: 0.5 });
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSeatedPart(params);
  }
}
