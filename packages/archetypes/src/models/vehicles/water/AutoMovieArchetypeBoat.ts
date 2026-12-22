import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BOAT_BANDS } from "../../../internal/watercraft-geometry/BOAT_BANDS";
import { BOAT_RECIPE_CANOE } from "../../../internal/watercraft-geometry/BOAT_RECIPE_CANOE";
import { BOAT_RECIPE_ESTIMATES } from "../../../internal/watercraft-geometry/BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_LAUNCH } from "../../../internal/watercraft-geometry/BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_LOCK } from "../../../internal/watercraft-geometry/BOAT_RECIPE_LOCK";
import { BOAT_RECIPE_RAIL } from "../../../internal/watercraft-geometry/BOAT_RECIPE_RAIL";
import { BOAT_RECIPE_ROWBOAT } from "../../../internal/watercraft-geometry/BOAT_RECIPE_ROWBOAT";
import { BOAT_RECIPE_THWART } from "../../../internal/watercraft-geometry/BOAT_RECIPE_THWART";
import { BOAT_RECIPE_TRANSOM } from "../../../internal/watercraft-geometry/BOAT_RECIPE_TRANSOM";
import { BOAT_RECIPE_UNITS } from "../../../internal/watercraft-geometry/BOAT_RECIPE_UNITS";
import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";

/** The canonical producer and authoring contract for boats. */
export namespace AutoMovieArchetypeBoat {
  /**
   * Build the selected open boat and its named contacts.
   *
   * The origin is on the reference waterline at midships, with the bow toward
   * local `+Z`. Canoe thwarts face forward. Rowing thwarts face aft, and the
   * rowboat's `sternSeat` faces forward. The `floor`, `gunwale`, `bow`, and
   * `stern` mark surfaces and edges for standing and boarding. A rowboat has
   * two built-in oars with lock, lift, hand, and blade sites. The compiled
   * model's `runningGear` product gives the hull and oars that
   * `AutoMovieMotionRowing.pull` rows along a trajectory.
   *
   * @param params Source location, saved boat kind, scene ID, and the
   *   applicable catalogue choices and fixed dimensions. A `launch` uses its
   *   dedicated hull.
   * @param seed Chooses omitted catalogue values and draws dimensions.
   *   Without a seed, a value left free is refused.
   * @returns The boat model declaration including its running gear.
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

  /** The canonical factories for saved kinds, read after the catalogue loads. */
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
   * - `launch`: a Navy pulling boat with five thwarts,
   *   `AutoMovieArchetypePullingBoat`.
   */
  export type Kind = "rowboat" | "canoe" | "launch";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["rowboat", "canoe", "launch"];

  /** Authored width of the gunwale's rail where a boarding hand takes it, metres. */
  export const RAIL: number = BOAT_RECIPE_RAIL;

  /** Authored depth of a thwart fore and aft, metres. */
  export const THWART: number = BOAT_RECIPE_THWART;

  /** Authored width of a transom as a share of the beam. */
  export const TRANSOM: number = BOAT_RECIPE_TRANSOM;

  /** Authored construction sizes of the hulls. */
  export const ESTIMATES: Readonly<IEstimates> = BOAT_RECIPE_ESTIMATES;

  /** Authored height of the oar's pivot above the gunwale, metres. */
  export const LOCK: number = BOAT_RECIPE_LOCK;

  /** Authored places of a rowboat's seats; its oarlocks stand amidships. */
  export const ROWBOAT: Readonly<IRowboat> = BOAT_RECIPE_ROWBOAT;

  /** Places of a canoe's seats. */
  export const CANOE: Readonly<ICanoe> = BOAT_RECIPE_CANOE;

  /** Count and places of a launch's thwarts. */
  export const LAUNCH: Readonly<ILaunch> = BOAT_RECIPE_LAUNCH;

  /**
   * The affordance ids; a kind lacks the ids of the parts it does not have:
   *
   * - `thwart0` to `thwart4`: the seats across the boat, a rowboat's rowing
   *   thwart first.
   * - `sternSeat`: a rowboat's seat at its stern, facing forward.
   * - `floor`: the floorboards, where people stand.
   * - `gunwale`: the left gunwale amidships, taken while boarding.
   * - `bow`, `stern`: the stem's and the stern's top edges, a canoe's at its
   *   `endHeight`.
   * - `leftOarlock`, `rightOarlock`: a rowboat's oars' turn about the upright
   *   through the oarlock, a positive travel swinging the blade toward the
   *   bow.
   * - `leftOar`, `rightOar`: each oar's lift about the oarlock's pin, riding its
   *   oarlock; a positive travel raises the blade out of the water from its
   *   working depth.
   * - `leftHandle`, `rightHandle`: each oar's handle, riding its oar.
   * - `leftBladeTip`, `rightBladeTip`: each blade's outer end, a surface as deep
   *   as the blade whose `+Y` points out along the oar, riding its oar.
   */
  export type Affordance =
    | "thwart0"
    | "thwart1"
    | "thwart2"
    | "thwart3"
    | "thwart4"
    | "sternSeat"
    | "floor"
    | "gunwale"
    | "bow"
    | "stern"
    | "leftOarlock"
    | "rightOarlock"
    | "leftOar"
    | "rightOar"
    | "leftHandle"
    | "rightHandle"
    | "leftBladeTip"
    | "rightBladeTip";

  /** Every affordance id, for a caller that reads an id at run time. */
  export const AFFORDANCES: readonly Affordance[] = [
    "thwart0",
    "thwart1",
    "thwart2",
    "thwart3",
    "thwart4",
    "sternSeat",
    "floor",
    "gunwale",
    "bow",
    "stern",
    "leftOarlock",
    "rightOarlock",
    "leftOar",
    "rightOar",
    "leftHandle",
    "rightHandle",
    "leftBladeTip",
    "rightBladeTip",
  ];

  /**
   * The free dimensions, metres unless stated; a kind lacks those of the parts
   * it does not have:
   *
   * - `length`, `beam`: overall.
   * - `depth`: the hull amidships, bottom to gunwale.
   * - `draft`: the hull's bottom below the waterline the model stands on: the
   *   hull's own figure for a rowboat, its band for a canoe and a launch.
   * - `endHeight`: a canoe's bow and stern above its bottom.
   * - `seatHeight`: a canoe's seats above its bottom.
   * - `bladeLength`, `bladeWidth`: a rowboat's oar blades.
   * - `mass`: the empty hull, kilograms.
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
    | "mass";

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
  export type Model =
    | "thamesSkiff"
    | "whitehallSkiff"
    | "whitehall17"
    | "prospector16"
    | "discovery169"
    | "spiritII"
    | "minnesotaII";

  /** A canoe's layups, each with its own read mass. */
  export type Layup =
    | "fiberglass"
    | "tuffStuff"
    | "tuffStuffExpedition"
    | "aramidLite"
    | "blueSteel"
    | "polyethylene"
    | "flexCore"
    | "aramidUltraLight"
    | "superLite"
    | "intekPolyester"
    | "intekCarbon"
    | "intek";

  /**
   * The parameters: source location, the kind, its read hull and a canoe's
   * layup, and any free dimension the kind has fixed to a value inside its
   * band or limit.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Author measurements specific to one offered hull (e.g. `whitehall17` draft). */
    readonly measurements?: Partial<
      Record<Model, Partial<Record<Dimension, number>>>
    >;

    /** Catalogue hull for `rowboat` or `canoe`. The launch uses its own hull. */
    model?: Model;

    /** Layup among the selected canoe hull's options. */
    layup?: Layup;

    /** Saved kind used to select the factory and applicable dimensions. */
    kind: Kind;

    /** The model's id, unique in a scene; `boat` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BOAT_BANDS;

  /** The bottom board's size, `bottom` of `ESTIMATES`. */
  export interface IEstimatesBottom {
    /** The bottom board's width as a share of the beam. */
    beam: number;

    /** The bottom board's length as a share of the hull's length. */
    length: number;

    /** The bottom board's thickness, metres. */
    thickness: number;
  }

  /** The floorboards' size, `floor` of `ESTIMATES`. */
  export interface IEstimatesFloor {
    /** The floorboards' width as a share of the beam. */
    beam: number;

    /** The floorboards' length as a share of the hull's length. */
    length: number;

    /** The floorboards' thickness, metres, laid on the bottom board. */
    thickness: number;
  }

  /** Each seat's width, `seats` of `ESTIMATES`. */
  export interface IEstimatesSeats {
    /** A rowboat's rowing thwart's width as a share of the beam there. */
    rowing: number;

    /** A rowboat's forward thwart's width as a share of the beam there. */
    forward: number;

    /** A canoe's bow seat's width as a share of the beam there. */
    canoeBow: number;

    /** A canoe's stern seat's width as a share of the beam there. */
    canoeStern: number;

    /** A launch's thwarts' width as a share of the beam where each stands. */
    launch: number;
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

  /** The hull's construction sizes, the shape of `ESTIMATES`. */
  export interface IEstimates {
    /** The bottom board's shares of the beam and length and its thickness. */
    bottom: Readonly<IEstimatesBottom>;

    /** The floorboards' shares of the beam and length and their thickness. */
    floor: Readonly<IEstimatesFloor>;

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

    /** Each seat's width as a share of the beam where it stands. */
    seats: Readonly<IEstimatesSeats>;
  }
}
