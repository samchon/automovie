import type {
  IAutoMovieEnvironmentCarrierFitting,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieEnvironmentStair,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import { declareEnvironment } from "../../internal/templates/declareEnvironment";
import { declareEnvironmentBuilding } from "../../internal/templates/declareEnvironmentBuilding";
import { declareEnvironmentLift } from "../../internal/templates/declareEnvironmentLift";
import type { IAutoMovieEnvironmentBuildingFootprint } from "./IAutoMovieEnvironmentBuildingFootprint";
import type { IAutoMovieEnvironmentBuildingPoint } from "./IAutoMovieEnvironmentBuildingPoint";

/** A layout and its buildings and lift installations. */
export namespace AutoMovieEnvironmentLayout {
  /** The room pair joined by an opening; `to` is null for outdoors. */
  export interface IBuildingOpeningBetween {
    /** First room, whose positive Z faces toward the second room or outdoors. */
    readonly from: string;
    /** Second room, or null when the opening leads outdoors. */
    readonly to: string | null;
  }

  /** Exact XZ wall segment for openings where the room pair is ambiguous. */
  export interface IBuildingOpeningEdge {
    /** First endpoint of the authored segment. */
    readonly from: IAutoMovieEnvironmentBuildingPoint;
    /** Second endpoint of the authored segment. */
    readonly to: IAutoMovieEnvironmentBuildingPoint;
  }

  /** Shared fields for an opening between rooms or to the outdoors. */
  export interface IBuildingOpeningBase
    extends Readonly<Pick<IAutoMovieEnvironmentOpening, "kind" | "sill" | "outline">> {
    /** Unique within this level and distinct from its room IDs. */
    readonly id: string;
    /** Room relationship selected by this opening. */
    readonly between: IBuildingOpeningBetween;
    /** Exact XZ wall segment when the room pair identifies multiple walls. */
    readonly edge?: string | IBuildingOpeningEdge;
    /**
     * Signed offset in metres from the selected wall's centre along its local
     * +X.
     */
    readonly offset: number;
  }

  /** An empty hole. One walks through it where its sill is 0. */
  export interface IBuildingBareOpening extends IBuildingOpeningBase {
    /** Not admitted: the filled opening takes what stands in the hole. */
    readonly fill?: never;
    /** Clear opening width in metres. */
    readonly width: number;
    /** Clear opening height in metres. */
    readonly height: number;
  }

  /**
   * An opening with a door, window, gate, hatch or any other thing of the caller in it.
   *
   * Without an `outline` the hole is as large as the thing's frame. A stated one is cut
   * as it is, and a part that is wider or higher than it is reported and keeps its size.
   *
   * A leaf that stands clear of the way makes it a passage: its threshold is walkable
   * and, between two rooms, its passage connector is open. The swept volume and the
   * environment's `clearance` findings read the travel of the joints that `fill` names.
   */
  export interface IBuildingFilledOpening extends IBuildingOpeningBase {
    /** Not admitted: `outline` states a hole that is not of the frame's size. */
    readonly width?: never;
    /** Not admitted: `outline` states a hole that is not of the frame's size. */
    readonly height?: never;
    /**
     * The thing with its frame, the site that a body passes and the joints that open it.
     *
     * A part meets them by the public names of its site and controls, and stands by its
     * port `mount` at the middle of the hole's foot. A part that calls them otherwise
     * maps its names in its use's `slot.names`. A name that the part does not publish is
     * reported with those that it does.
     */
    readonly fill: IAutoMovieEnvironmentOpeningFillModel;
  }

  /**
   * An opening by what fills it: the caller's thing as `fill`, or nothing, for which its
   * `width` and `height` are stated. Its `kind` is only its name in the building's record.
   */
  export type IBuildingOpening = IBuildingFilledOpening | IBuildingBareOpening;

  /** One storey with named floor regions and optional wall openings. */
  export interface IBuildingLevel {
    /** Path segment within this building. */
    readonly id: string;

    /**
     * Height of the finished floor above the building origin, in metres.
     * Omission starts at zero or follows the previous level.
     */
    readonly elevation?: number;

    /** Clear height up from the floor, in metres. */
    readonly height: number;

    /** Named segments and arcs shared by this level's rooms and openings. */
    readonly edges?: IAutoMovieEnvironmentLevel["edges"];

    /** Changes to the walls identified by room pair or named edge. */
    readonly walls?: IAutoMovieEnvironmentLevel["walls"];

    /** Omit the ceiling when true. */
    readonly open?: boolean;

    /** Named regions, with at least one room. */
    readonly rooms: Readonly<
      Record<string, IAutoMovieEnvironmentBuildingFootprint>
    >;

    /** Authored openings. Omission leaves walls intact. */
    readonly openings?: readonly IBuildingOpening[];
  }

  /**
   * A building defined by levels, rooms and interior stairs. One of which only the
   * outside is seen is a `mass` of the environment itself.
   */
  export interface IBuildingProps {
    /** SRGB exterior and partition swatch. */
    readonly color: string;

    /**
     * What else the walls look like and are made of. Without a material they are
     * dull and no metal where this states nothing.
     */
    readonly finish?: Omit<IAutoMovieEnvironmentFinish, "color">;
    /** Storeys in floor order. Explicit heights may overlap where solids stay separate. */
    readonly levels: readonly IBuildingLevel[];
    /** Wall thickness in metres, centred on each plan edge. */
    readonly wallThickness: number;
    /** Floor and top-slab thickness in metres. */
    readonly slabThickness: number;
    /** The floors; AutoMovieEnvironmentDefaults.FLOOR when absent. */
    readonly floor?: IAutoMovieEnvironmentFinish;
    /** Interior stairs; their footprints are cut into the adjoining slabs. */
    readonly stairs?: readonly IAutoMovieEnvironmentStair[];
  }

  /**
   * A stop aligned to a named world sill. The sill must lie on the shaft axis
   * with the same upright orientation and landing direction.
   */
  export interface ILiftAnchorStop {
    /** Selects an anchored stop; optional, since `anchor` alone implies it. */
    type?: "anchor";
    /** Existing placed anchor whose upright sill the shaft must align to. */
    anchor: readonly [entry: string, ...anchors: string[]];
    /** Not admitted: the anchor sets the stop's height. */
    height?: never;
    /** Key of the entrance through which one leaves the car there; the first when absent. */
    entrance?: string;
  }

  /** A tagged stop at a lift-local floor height. */
  export interface ILiftHeightStop {
    /** Selects a stop at a local height. */
    type: "height";
    /** Finite floor height above the lift placement, in metres. */
    height: number;
    /** Not admitted: the height places the stop. */
    anchor?: never;
    /** Key of the entrance through which one leaves the car there; the first when absent. */
    entrance?: string;
  }

  /** A local metre height or a named world sill constraint. */
  export type ILiftStop = number | ILiftHeightStop | ILiftAnchorStop;

  /** The stop the cab stands at and the state of its two door layers. */
  export interface ILiftRest {
    /** Key of the stop whose sill the cab meets. */
    stop: string;

    /** The state of the cab's doors and of that stop's landing doors. */
    doors: "closed" | "open";
  }

  /** One way out of the car, and the doors that a landing has before it. */
  export interface ILiftEntrance {
    /**
     * Site of the car through or over which one leaves it: an opening, or a floor, left
     * over the edge that lies nearest the outside of the car.
     */
    readonly site: string;

    /** The joints of the car that open it; none when absent. */
    readonly joints?: readonly string[];

    /**
     * The doors of a landing before it; none when absent. Each of their joints goes with the
     * one at the same place in `joints` by as much, so both of a pair have one unit. One
     * that has none there moves by itself.
     */
    readonly doors?: IAutoMovieEnvironmentOpeningFillModel;
  }

  /**
   * A lift's shaft, stops and rest state, and the three things of the caller in it: the car,
   * the landing doors of its entrances and the call plate. Any may be a part, which meets
   * the names here by its public sites and controls and stands by its port `mount` where it
   * is a door or a plate. A part that calls them otherwise maps its names in its use's
   * `slot.names`. None is resized.
   *
   * Adjacent sills must be farther apart than the landing doors are high for their openings
   * to fit.
   */
  export interface ILiftProps {
    /**
     * At least two named local-height or anchor constraints on one vertical
     * shaft.
     */
    stops: Readonly<Record<string, ILiftStop>>;

    /** Where the cab stands and whether its doors are open. */
    rest: ILiftRest;

    /**
     * Metres between the cab floor edge and the fixed landing edge, at least as much as the layers of the car's leaves take.
     *
     * @exclusiveMinimum 0
     */
    gap: number;

    /**
     * Positive landing floor depth beyond its edge, metres along local +Z.
     *
     * @exclusiveMinimum 0
     */
    landingDepth: number;

    /**
     * Positive distance above and below each stop in metres. The landing doors
     * follow the car doors fully over the nearer half and taper to rest at the
     * limit. Defaults to 0.35 m. For a custom profile, give rows of door gain
     * against signed distance from the stop in metres.
     */
    unlocking?: number | IAutoMovieRigCouplingSum.ITable;

    /** The shaft's and the landings' own sizes and faces. */
    build: ILiftBuild;

    /** The car. Its own `+Y` is up. */
    car: AutoMovieEnvironmentTrack.ICar["model"];

    /**
     * Site of the car that runs on the shaft's axis and lies at the height of a stop; that
     * of the first entrance when absent.
     */
    runs?: string;

    /** The ways out of the car, by names of the caller's own. At least one. */
    entrances: Readonly<Record<string, ILiftEntrance>>;

    /** What is fixed beside the doors of each stop, such as its call button; none when absent. */
    call?: Omit<IAutoMovieEnvironmentCarrierFitting, "id">;
  }

  /** What a lift stands in, whatever the car is made of. */
  export interface ILiftBuild {
    /**
     * Thickness of the shaft's walls, metres.
     *
     * @exclusiveMinimum 0
     */
    wall: number;

    /**
     * Depth of the shaft below the car at the lowest stop, metres; 0 when absent.
     *
     * @minimum 0
     */
    pit?: number;

    /**
     * Height of the shaft above the car at the highest stop, metres; 0 when absent.
     *
     * @minimum 0
     */
    overhead?: number;

    /**
     * Thickness of each landing's floor, metres.
     *
     * @exclusiveMinimum 0
     */
    slab: number;

    /** The shaft's faces; those of AutoMovieEnvironmentDefaults.LIFT when absent. */
    shaft?: IAutoMovieEnvironmentFinish;

    /** The landings' faces; those of AutoMovieEnvironmentDefaults.LIFT when absent. */
    landing?: IAutoMovieEnvironmentFinish;
  }

  /** Declare one place, retaining forward references and source order. */
  export function create(
    declaration: Omit<IAutoMovieEnvironmentDeclaration, "type">,
  ): IAutoMovieEnvironmentDeclaration {
    return declareEnvironment(declaration);
  }

  /**
   * Define a building from metre floor plans.
   *
   * It stands and leans as its place does. Room anchors are named
   * `<level>/<room>` and openings `<level>/<opening>`, the latter with their +Z
   * pointing from the first room toward the second or outdoors.
   *
   * @param props Floor plans, stairs and what the caller puts into the openings.
   * @returns The building's declaration. The compiler validates its openings.
   */
  export function building(
    props: IBuildingProps,
  ): ReturnType<typeof declareEnvironmentBuilding> {
    return declareEnvironmentBuilding(props);
  }

  /**
   * Define a lift whose cab, door panels and stopped landings can be staged
   * together. Local +Y is up. The declaration exports `stops/<stop>` at the sill, its
   * +Z out of the cab, `stops/<stop>/approach` at the landing's outer edge and
   * `stops/<stop>/call` at the site of the `call` plate. The cab is the prop
   * `<lift>/cab` with the sites of the caller's car, and each landing, prop
   * `<lift>/stops/<stop>/landing`, carries a `floor` and an entrance-wide `sill`
   * surface, where `<lift>` is the placed entry's scoped id.
   *
   * The connector `travel` joins the neighbouring stops. The swept volume and the
   * environment's `clearance` findings read the joints of the landing doors. By the
   * `couplings` of the declaration these follow the car's while the car stands at the
   * stop, so a state or an act moves only the car and its doors.
   *
   * @param input The stops, the rest state, the clearances and the caller's things.
   * @returns The lift declaration. Placement reports findings on the car, the
   *   dimensions, the stops and the rest state.
   */
  export function lift(
    input: ILiftProps,
  ): ReturnType<typeof declareEnvironmentLift> {
    return declareEnvironmentLift(input);
  }
}
