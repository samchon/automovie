import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBoatPart } from "../../../internal/part-templates/water/declareBoatPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BOAT_BANDS } from "../../../internal/watercraft-geometry/BOAT_BANDS";
import { BOAT_COLORS } from "../../../internal/watercraft-geometry/BOAT_COLORS";
import type { BOAT_MODELS } from "../../../internal/watercraft-geometry/BOAT_MODELS";
import { BOAT_RECIPE_CANOE } from "../../../internal/watercraft-geometry/BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_LAUNCH } from "../../../internal/watercraft-geometry/BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_ROWBOAT } from "../../../internal/watercraft-geometry/BOAT_RECIPE_ROWBOAT";
import { BOAT_RECIPE_SIZES } from "../../../internal/watercraft-geometry/BOAT_RECIPE_SIZES";
import { BOAT_RECIPE_UNITS } from "../../../internal/watercraft-geometry/BOAT_RECIPE_UNITS";
import { BOAT_REFERENCE } from "../../../internal/watercraft-geometry/BOAT_REFERENCE";
import type { IBoatForm } from "../../../internal/watercraft-geometry/IBoatForm";
import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";

/**
 * Declares an open boat: a rowboat, a canoe, a pulling boat, or a boat of the
 * author's own form, such as a whaleboat or a double-ended rowing boat.
 */
export namespace AutoMovieArchetypeBoat {
  /**
   * Build an open boat of a named kind or of the author's own form, with its
   * seats and named contacts.
   *
   * The origin is on the reference waterline at midships, with the bow toward
   * local `+Z`. Canoe thwarts face forward. Rowing thwarts face aft, and the
   * rowboat's `sternSeat` faces forward. The `inside`, `gunwale`, `bow`, and
   * `stern` mark surfaces and edges for standing and boarding. A rowboat has two
   * oars and a launch one a side at every thwart, each in a horned lock that
   * turns, lets the oar lift and lets its blade feather.
   *
   * The hull is simplified to upright sides over a flat bottom, parallel
   * amidships and straight to both ends. A canoe's sides rise to its end posts.
   *
   * @param params Source location, boat kind or author's own form, scene ID, and
   *   the applicable catalogue choices and fixed dimensions.
   * @param seed Chooses omitted catalogue values and draws dimensions.
   *   Without a seed, a value left free is reported.
   * @returns The boat model declaration with its oars.
   */
  export function create(
    params: AutoMovieArchetypeBoat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  > {
    return createBoatArchetype(params, seed);
  }

  /** The `create` of the family that builds each named kind, which takes that family's params. */
  export const PRODUCERS = {
    get rowboat(): (
      params: AutoMovieArchetypeRowboat.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeRowboat.Affordance,
      AutoMovieArchetypeRowboat.Dimension
    > {
      return AutoMovieArchetypeRowboat.create;
    },
    get canoe(): (
      params: AutoMovieArchetypeCanoe.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCanoe.Affordance,
      AutoMovieArchetypeCanoe.Dimension
    > {
      return AutoMovieArchetypeCanoe.create;
    },
    get launch(): (
      params: AutoMovieArchetypePullingBoat.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePullingBoat.Affordance,
      AutoMovieArchetypePullingBoat.Dimension
    > {
      return AutoMovieArchetypePullingBoat.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /**
   * The kinds:
   *
   * - `rowboat`: a fixed-seat rowboat with oars, `AutoMovieArchetypeRowboat`.
   * - `canoe`: a tandem canoe, `AutoMovieArchetypeCanoe`.
   * - `launch`: a pulling boat of several thwarts, a Navy boat's five until
   *   stated, `AutoMovieArchetypePullingBoat`.
   */
  export type Kind = "rowboat" | "canoe" | "launch";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    rowboat: true,
    canoe: true,
    launch: true,
  });

  /** Estimated width of the gunwale's rail where a boarding hand takes it, metres. */
  export const RAIL: number = BOAT_REFERENCE.rowboat.rail!;

  /** Estimated depth of a thwart fore and aft, metres. */
  export const THWART: number = BOAT_REFERENCE.rowboat.thwartDepth!;

  /** Estimated width of a transom as a share of the beam. */
  export const TRANSOM: number = BOAT_REFERENCE.rowboat.transomWidth!;

  /** Estimated construction sizes of the hulls. */
  export const SIZES: Readonly<ISizes> = BOAT_RECIPE_SIZES;

  /** Estimated height of the oar's pivot above the gunwale, metres. */
  export const LOCK: number = BOAT_REFERENCE.rowboat.lock!;

  /** Estimated places of a rowboat's seats; its oarlocks stand amidships. */
  export const ROWBOAT: Readonly<IRowboat> = BOAT_RECIPE_ROWBOAT;

  /** Places of a canoe's seats. */
  export const CANOE: Readonly<ICanoe> = BOAT_RECIPE_CANOE;

  /** Count and places of a launch's thwarts. */
  export const LAUNCH: Readonly<ILaunch> = BOAT_RECIPE_LAUNCH;

  /**
   * The affordance ids; a kind lacks the ids of the parts it does not have:
   *
   * - `thwart0` onward: the seats across the boat, a rowboat's rowing
   *   thwart first and a launch's from its stern to its bow.
   * - `sternSeat`: a rowboat's seat at its stern, facing forward.
   * - `inside`: the floorboards, where people stand.
   * - `gunwale`: the left gunwale amidships, taken while boarding.
   * - `bow`, `stern`: the stem's and the stern's top edges, a canoe's at its
   *   `endHeight`.
   * - `leftOarlock`, `rightOarlock`: a rowboat's oars' turn about the upright
   *   through the oarlock, a positive travel swinging the blade toward the
   *   bow.
   * - `leftOar`, `rightOar`: each oar's lift about the oarlock's pin, riding its
   *   oarlock; a positive travel raises the blade out of the water from its
   *   working depth.
   * - `leftFeather`, `rightFeather`: each blade's turn about its own oar, riding
   *   it, from square in the water to flat over it.
   * - `leftGrip`, `rightGrip`: each oar's handle, riding its oar.
   * - `leftTip`, `rightTip`: each blade's outer end, a surface as deep
   *   as the blade whose `+Y` points out along the oar, riding its feather.
   *
   * A launch has the same ids for each thwart, with the thwart's number behind
   * them: `leftGrip2` is the handle of the left oar pulled from `thwart2`.
   */
  export type Affordance =
    | `thwart${number}`
    | "sternSeat"
    | "inside"
    | "gunwale"
    | "bow"
    | "stern"
    | `${"left" | "right"}${OarPart}`
    | `${"left" | "right"}${OarPart}${number}`;

  /** What an oar's affordance ids end with, after its side of the boat. */
  export type OarPart =
    | "Oarlock"
    | "Oar"
    | "Feather"
    | "Grip"
    | "Tip";

  /**
   * The affordance ids of every boat of up to eight thwarts, for a caller that
   * reads an id at run time. A longer launch counts on in the same way.
   */
  export const AFFORDANCES: readonly Affordance[] = [
    "thwart0",
    "thwart1",
    "thwart2",
    "thwart3",
    "thwart4",
    "thwart5",
    "thwart6",
    "thwart7",
    "sternSeat",
    "inside",
    "gunwale",
    "bow",
    "stern",
    ...(["", 0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((bench) =>
      (["Oarlock", "Oar", "Feather", "Grip", "Tip"] as const).flatMap(
        (part) =>
          (["left", "right"] as const).map((side) => `${side}${part}${bench}` as const),
      ),
    ),
  ];

  /**
   * The free dimensions, metres unless stated; a kind lacks those of the parts
   * it does not have:
   *
   * - `length`, `beam`: overall.
   * - `depth`: the hull amidships, bottom to gunwale.
   * - `draft`: the hull's bottom below the waterline the model stands on: the
   *   hull's own figure for a rowboat, its band for a canoe and a launch until the
   *   author states the loaded boat's.
   * - `endHeight`: a canoe's bow and stern above its bottom.
   * - `seatHeight`: a canoe's seats above its bottom.
   * - `bladeLength`, `bladeWidth`: the oars' blades.
   * - `mass`: the empty hull, kilograms.
   *
   * Every kind also has these, each at its `REFERENCE` until stated:
   *
   * - `parallel`: the run amidships over which the sides stay at the full beam.
   * - `bottomBoard`, `plank`, `post`, `rail`: the thicknesses of the bottom and the
   *   sides, the square section of the end posts, and the gunwale rail's
   *   diameter.
   * - `floorWidth`, `floorLength`: the floorboards' shares of the beam and of the
   *   length; `floorBoard`: their thickness.
   * - `thwartDepth`, `seatBoard`: a seat's depth fore and aft and its thickness.
   * - `ledge`: the bow's and the stern's step along the boat.
   *
   * A hull with a transom has its width as a share of the beam, `transomWidth`,
   * and its thickness, `transomBoard`. An oared hull has these:
   *
   * - `lock`, `lockStep`: the oar's pivot above the gunwale, and how much higher
   *   the left one stands, so that overlapping handles pass over each other.
   * - `lockAft`: the pivot astern of its rower's thwart's near edge.
   * - `oarInboard`, `oarLength`: an oar from its pivot to the handle's end, and
   *   over all.
   * - `loom`, `gripDiameter`, `gripLength`, `bladeThickness`: an oar's own sizes.
   * - `lockBar`: the diameter of its lock's horns, which stand clear of the loom by
   *   half as much, and `lockShank` that of the shank on which it turns.
   * - `oarSweep`: how far an oar turns in its lock to either side of square,
   *   degrees.
   * - `bladeClear`: how high the lifted blade's lower edge stands over the water.
   *
   * A rowboat has `lockOverSeat`, its lower lock over the rowing thwart,
   * `forwardThwart`, its second thwart ahead of the first, and `sternThwart`, the
   * stern seat's front edge ahead of the transom. A canoe has `bowSeatAhead` and
   * `sternSeatAstern`, its seats' front edges from the middle. A launch has
   * `thwartRoom`, from one thwart to the next, `thwartBelow`, the thwarts below
   * the gunwale, and `thwarts`, their count.
   */
  export type Dimension =
    | "length"
    | "beam"
    | "depth"
    | "draft"
    | "endHeight"
    | "seatHeight"
    | "bladeLength"
    | "bladeWidth"
    | "mass"
    | "parallel"
    | "bottomBoard"
    | "plank"
    | "post"
    | "rail"
    | "floorWidth"
    | "floorLength"
    | "floorBoard"
    | "thwartDepth"
    | "seatBoard"
    | "ledge"
    | "transomWidth"
    | "transomBoard"
    | "lock"
    | "lockStep"
    | "lockAft"
    | "oarInboard"
    | "oarLength"
    | "loom"
    | "lockBar"
    | "lockShank"
    | "gripDiameter"
    | "gripLength"
    | "bladeThickness"
    | "bladeClear"
    | "oarSweep"
    | "lockOverSeat"
    | "forwardThwart"
    | "sternThwart"
    | "bowSeatAhead"
    | "sternSeatAstern"
    | "thwartRoom"
    | "thwartBelow"
    | "thwarts";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOAT_RECIPE_UNITS;

  /**
   * The read hulls, each picked whole:
   *
   * - `thamesSkiff`, `whitehallSkiff`, `whitehall17`: the rowboats' Thames skiff,
   *   Whitehall skiff and Glen-L 17 ft Whitehall.
   * - `prospector16`, `discovery169`, `spiritII`, `minnesotaII`: the canoes'
   *   Prospector 16, Discovery 169, Spirit II and Minnesota II.
   */
  export type Model = keyof typeof BOAT_MODELS.rowboat | keyof typeof BOAT_MODELS.canoe;

  /** A canoe's layups, each with its own read mass. */
  export type Layup = {
    [K in keyof typeof BOAT_MODELS.canoe]: keyof (typeof BOAT_MODELS.canoe)[K]["layups"];
  }[keyof typeof BOAT_MODELS.canoe];

  /**
   * What a boat has: its stern and how its crew moves it. Each kind is one of them, and
   * the parts, seats and sizes of a boat follow from it.
   */
  export type IForm = IBoatForm;

  /**
   * The parts that have a color of their own:
   *
   * - `hull`: the painted hull.
   * - `wood`: the rails, the floorboards and the seats.
   * - `oar`, `blade`, `oarlock`: each oar's wood, its blade and its lock.
   */
  export type Colored =
    | "hull"
    | "wood"
    | "oar"
    | "blade"
    | "oarlock";

  /** The authored colors of a boat whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    BOAT_COLORS;

  /** The parameters of a boat of a named kind, or of the author's own form. */
  export type IParams = INamedParams | IOwnParams;

  /** A boat of a named kind. */
  export interface INamedParams extends ISharedParams {
    /** Which kind. */
    kind: Kind;
  }

  /**
   * A boat of no named kind, such as a double-ended rowing boat, a whaleboat or a
   * canoe with a transom. Its author states each size that no reference gives.
   */
  export interface IOwnParams extends ISharedParams {
    /** Selects the author's own form. */
    kind: "own";

    /** What the boat has. */
    form: IForm;

    /** What it is called; `boat` when absent. */
    name?: string;
  }

  /**
   * What every boat takes: source location, a kind's read hull and a canoe's layup, and
   * any free dimension the boat has. A size that differs from the catalogue hull's is
   * taken with a finding.
   */
  export interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /**
     * Author measurements specific to one offered hull (e.g. `whitehall17`
     * draft); none when absent.
     */
    readonly measurements?: Partial<
      Record<Model, Partial<Record<Dimension, number>>>
    >;

    /**
     * Catalogue hull of a `rowboat` or a `canoe`, or `specimen` for a hull that
     * the author measures: its length, beam, depth, draft and mass, and a canoe's
     * `endHeight`. A launch is stated by its dimensions and reports a model.
     */
    model?: Model | "specimen";

    /** Layup among the selected canoe hull's options. */
    layup?: Layup;

    /**
     * How many thwarts a launch has; `LAUNCH.thwarts` when absent. Another kind
     * reports one.
     *
     * @type uint32
     * @minimum 1
     */
    thwarts?: number;

    /**
     * Whether a rowboat or a launch has its oars and locks; `fitted` when absent. A
     * rowboat has one pair, a launch one oar a side at every thwart. A canoe has
     * neither and reports a choice.
     */
    oars?: "fitted" | "none";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `boat` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BOAT_BANDS;

  /**
   * The estimated size of each part whose maker publishes none, by kind. Any
   * positive value may be stated in its place, `lockStep` may be zero, and
   * `thwarts` is a whole number.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = BOAT_REFERENCE;

  /** The floorboards' size, `inside` of `SIZES`. */
  export interface ISizesFloor {
    /** The floorboards' width as a share of the beam. */
    beam: number;

    /** The floorboards' length as a share of the hull's length. */
    length: number;

    /** The floorboards' thickness, metres, laid on the bottom board. */
    thickness: number;
  }

  /** A rowboat's seat places, the shape of `ROWBOAT`. */
  export interface IRowboat {
    /** The forward thwart's distance ahead of the rowing thwart, metres. */
    forward: number;

    /** The stern seat's front edge's distance ahead of the transom, metres. */
    stern: number;
  }

  /** A canoe's seat places, the shape of `CANOE`. */
  export interface ICanoe {
    /** The bow seat's front edge's distance ahead of the middle, metres. */
    bow: number;

    /** The stern seat's front edge's distance astern of the middle, metres. */
    stern: number;
  }

  /** A launch's thwart layout, the shape of `LAUNCH`. */
  export interface ILaunch {
    /** How many thwarts the launch has. */
    thwarts: number;

    /** The distance between neighbouring thwarts, metres. */
    room: number;

    /** How far each thwart stands below the gunwale, metres. */
    below: number;
  }

  /** The hull's construction sizes, the shape of `SIZES`. */
  export interface ISizes {
    /** The bottom board's thickness, metres. */
    bottom: number;

    /** The floorboards' shares of the beam and length and their thickness. */
    floor: Readonly<ISizesFloor>;

    /** The stem's and a canoe's sternpost's square section, metres. */
    post: number;

    /** The side panels' thickness, metres. */
    plank: number;

    /** The transom's thickness, metres. */
    transom: number;

    /** A thwart board's thickness, metres. */
    seat: number;

    /**
     * The bow's and the stern's step along the boat, metres, centred half of it
     * inside the end.
     */
    ledge: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** The sizes of a boat's part; the count of its thwarts is a plain number. */
  export type PartDimension = Exclude<Dimension, "thwarts">;

  /** What the part of every boat takes: its sizes, each at its reference until stated. */
  export interface ISharedPartParams
    extends Readonly<
      Partial<Record<PartDimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** High-detail forms in the frames of the solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** What the part of a boat that can be rowed takes. */
  export interface IRowedPartParams extends ISharedPartParams {
    /** Whether a boat that is rowed has its oars and locks; `fitted` when absent. */
    readonly oars?: "fitted" | "none";
  }

  /** What the part of a boat that can have sweeps takes. */
  export interface ISweptPartParams extends IRowedPartParams {
    /**
     * How many thwarts a boat with sweeps has; `LAUNCH.thwarts` when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly thwarts?: number;
  }

  /** The part of a rowboat. */
  export interface IRowboatPartParams extends IRowedPartParams {
    readonly kind: "rowboat";

    /** The read hull whose sizes it takes; the Whitehall skiff when absent. */
    readonly model?: keyof typeof BOAT_MODELS.rowboat;
  }

  /** The part of a canoe. */
  export interface ICanoePartParams extends ISharedPartParams {
    readonly kind: "canoe";

    /** The read hull whose sizes it takes; the Discovery 169 when absent. */
    readonly model?: keyof typeof BOAT_MODELS.canoe;

    /** Layup supplying the hull mass. Omission uses the selected hull's reference layup. */
    readonly layup?: Layup;
  }

  /** The part of a pulling boat. */
  export interface ILaunchPartParams extends ISweptPartParams {
    readonly kind: "launch";
  }

  /**
   * The part of a boat of the author's own form. A size that no reference gives and its author
   * leaves out stays a dimension of that name, which the use of the part binds.
   */
  export interface IOwnPartParams extends ISweptPartParams {
    readonly kind: "own";

    /** What the boat has. */
    readonly form: IForm;
  }

  /** The parameters of a boat's part, by its kind. */
  export type IPartParams =
    | IRowboatPartParams
    | ICanoePartParams
    | ILaunchPartParams
    | IOwnPartParams;

  /**
   * Declare an open boat that floats at its waterline, with its bow toward local `+Z`.
   *
   * Its sites are those of {@link Affordance} that its kind has. Its controls are the turn of
   * each lock, the lift of each oar and the feather of each blade.
   */
  export function part(params: IPartParams = { kind: "rowboat" }): IAutoMoviePartAssembly {
    return declareBoatPart(params);
  }
}
