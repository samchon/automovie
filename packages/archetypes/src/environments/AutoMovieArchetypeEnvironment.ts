import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentModel,
  IAutoMovieEnvironmentModule,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../models/architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetypeElevator } from "../models/architecture/building/AutoMovieArchetypeElevator";
import { composeEnvironment } from "../internal/environment-declaration/composeEnvironment";
import { declareEnvironmentBuilding } from "../internal/environment-declaration/declareEnvironmentBuilding";
import { declareEnvironmentLift } from "../internal/environment-declaration/declareEnvironmentLift";
import { declareEnvironmentModel } from "../internal/environment-declaration/declareEnvironmentModel";
import { declareEnvironmentPassage } from "../internal/environment-declaration/declareEnvironmentPassage";
import { declareEnvironmentTerrain } from "../internal/environment-declaration/declareEnvironmentTerrain";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "./IAutoMovieArchetypeEnvironmentBuildingFootprint";
import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "./IAutoMovieArchetypeEnvironmentBuildingPoint";

/**
 * Places made of buildings, passages, lifts, ground and models.
 *
 * Each function but `create` returns a module: it states what stands at an item of
 * a recipe, or of any other declaration that the environment compiler reads.
 */
export namespace AutoMovieArchetypeEnvironment {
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
    readonly from: IAutoMovieArchetypeEnvironmentBuildingPoint;
    /** Second endpoint of the authored segment. */
    readonly to: IAutoMovieArchetypeEnvironmentBuildingPoint;
  }

  /** Shared fields for an opening between rooms or to the outdoors. */
  export interface IBuildingOpeningBase {
    /** Unique within this level and distinct from its room IDs. */
    readonly id: string;
    /** Room relationship selected by this opening. */
    readonly between: IBuildingOpeningBetween;
    /** Exact XZ wall segment when the room pair identifies multiple walls. */
    readonly edge?: IBuildingOpeningEdge;
    /**
     * Signed offset in metres from the selected wall's centre along its local
     * +X; omitted means centred.
     */
    readonly offset?: number;
  }

  /** Hinged leaf and frame from the existing door producer. */
  export interface IBuildingDoorOpening extends IBuildingOpeningBase {
    /** Selects the hinged-door opening variant. */
    readonly kind: "door";
    /** Not admitted: the door's leaf sets the opening's width. */
    readonly width?: never;
    /** Not admitted: the door's leaf sets the opening's height. */
    readonly height?: never;
    /** Not admitted: a doorway's sill is at floor level. */
    readonly sill?: never;
    /**
     * Nominal leaf and hardware choices; this producer owns placement identity
     * and hinge kind.
     */
    readonly door?: IBuildingDoorOptions;
    /**
     * Degrees the leaf stands open about its hinge, below 180 and within the
     * hinge's travel. Absent, it stands closed.
     *
     * A leaf that stands clear of the doorway makes it a passage: its threshold
     * is walkable and, between two rooms, its passage connector is open. Any
     * other door has neither.
     *
     * The opening states the leaf's travel as an `operation`: one revolute
     * panel `leaf` on the leaf element, turning from 0 to the hinge's travel
     * toward the side the door opens to, with states `closed` (0) and `open`
     * (this angle, or the hinge's travel without one). The swept volume and
     * the environment's `clearance` findings read it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    readonly open?: number;
  }

  /**
   * The hinged door's leaf and hardware variants a doorway accepts. The
   * building assigns its ID and kind, so a sliding door is not accepted.
   */
  export type IBuildingDoorOptions =
    | Omit<AutoMovieArchetypeDoor.ILeverParams, "id" | "kind">
    | Omit<AutoMovieArchetypeDoor.IKnobParams, "id" | "kind">
    | Omit<AutoMovieArchetypeDoor.IPlateParams, "id" | "kind">;

  /** Clear aperture with ground at its sill. */
  export interface IBuildingPassageOpening extends IBuildingOpeningBase {
    /** Selects a clear passage opening with its sill at floor level. */
    readonly kind: "passage";
    /** Not admitted: a passage has no door. */
    readonly door?: never;
    /** Not admitted: a passage has no leaf to stand open. */
    readonly open?: never;
    /** Not admitted: a passage's sill is at floor level. */
    readonly sill?: never;
    /** Clear opening width in metres. */
    readonly width: number;
    /** Clear opening height in metres. */
    readonly height: number;
  }

  /** Air opening above the floor, with no walking threshold. */
  export interface IBuildingWindowOpening extends IBuildingOpeningBase {
    /** Selects a window opening without a floor threshold. */
    readonly kind: "window";
    /** Not admitted: a window opening has no door. */
    readonly door?: never;
    /** Not admitted: a window opening has no leaf to stand open. */
    readonly open?: never;
    /** Opening width in metres. */
    readonly width: number;
    /** Opening height in metres. */
    readonly height: number;
    /** Height of the window sill above the finished floor, in metres. */
    readonly sill: number;
  }

  /** A typed door, clear passage or window opening. */
  export type IBuildingOpening =
    | IBuildingDoorOpening
    | IBuildingPassageOpening
    | IBuildingWindowOpening;

  /** One storey with named floor regions and optional wall openings. */
  export interface IBuildingLevel {
    /** Path segment within this building. */
    readonly id: string;

    /**
     * Height of the finished floor above the building origin, in metres.
     * Omission starts at zero or follows the previous level.
     */
    readonly elevation?: number;

    /**
     * Clear height up from the floor, in metres; defaults to 2.8 m for coarse
     * staging.
     */
    readonly height?: number;

    /** Named regions, with at least one room. */
    readonly rooms: Readonly<
      Record<string, IAutoMovieArchetypeEnvironmentBuildingFootprint>
    >;

    /** Authored openings. Omission leaves walls intact. */
    readonly openings?: readonly IBuildingOpening[];
  }

  /** A named room address within one building. */
  export interface IBuildingRoomAddress {
    /** Level id containing the room. */
    readonly level: string;
    /** Room id within that level. */
    readonly room: string;
  }

  /** The stair centreline endpoints in local XZ metres, lower first. */
  export interface IBuildingStairRun {
    /** Lower endpoint of the stair centreline. */
    readonly from: IAutoMovieArchetypeEnvironmentBuildingPoint;
    /** Upper endpoint of the stair centreline. */
    readonly to: IAutoMovieArchetypeEnvironmentBuildingPoint;
  }

  /** One straight interior stair using two adjacent levels and one plan run. */
  export interface IBuildingStair {
    /**
     * Path segment for the stair's named supports and link, unique within the
     * building.
     */
    readonly id: string;

    /** Address of the lower room. */
    readonly from: IBuildingRoomAddress;

    /** The next higher level and its receiving room. */
    readonly to: IBuildingRoomAddress;

    /** Centreline endpoints in the building plan, lower first. */
    readonly run: IBuildingStairRun;

    /** Clear tread width across the run, metres. */
    readonly width: number;

    /** Number of equal risers and treads including the upper tread. */
    readonly steps: number;
  }

  /** Shared appearance for either building geometry source. */
  export interface IBuildingPropsBase {
    /**
     * SRGB exterior and partition swatch, defaulting to a neutral masonry
     * color.
     */
    readonly color?: string;
  }

  /** A building defined by levels, rooms and optional interior stair runs. */
  export interface IBuildingLevelPlanProps extends IBuildingPropsBase {
    /** Selects the level-plan building variant. */
    readonly type: "levels";
    /** Not admitted: the levels' rooms set the footprint. */
    readonly footprint?: never;
    /** Not admitted: the levels set the height. */
    readonly height?: never;
    /** Levels in bottom-to-top order with nonoverlapping vertical interiors. */
    readonly levels: readonly IBuildingLevel[];
    /** Wall thickness in metres; defaults to 0.15 m, centred on each plan edge. */
    readonly wallThickness?: number;
    /** Floor and top-slab thickness in metres; defaults to 0.18 m. */
    readonly slabThickness?: number;
    /** Interior stair runs; their footprints are cut into the adjoining slabs. */
    readonly stairs?: readonly IBuildingStair[];
  }

  /** An exterior-only building mass. */
  export interface IBuildingExteriorProps extends IBuildingPropsBase {
    /** Selects the exterior-only building variant. */
    readonly type: "exterior";
    /** Not admitted: an exterior-only mass has no levels. */
    readonly levels?: never;
    /** Not admitted: an exterior-only mass has no stairs. */
    readonly stairs?: never;
    /** Not admitted: an exterior-only mass has no slabs. */
    readonly slabThickness?: never;
    /** Not admitted: an exterior-only mass has no interior walls. */
    readonly wallThickness?: never;
    /** Footprint of an exterior-only mass. */
    readonly footprint: IAutoMovieArchetypeEnvironmentBuildingFootprint;
    /** Exterior height in metres. */
    readonly height: number;
  }

  /** Building geometry source: level plans or an exterior-only mass. */
  export type IBuildingProps = IBuildingLevelPlanProps | IBuildingExteriorProps;

  /**
   * A stop aligned to a named world sill. The sill must lie on the shaft axis
   * with the same upright orientation and landing direction.
   */
  export interface ILiftAnchorStop {
    /** Selects an anchored stop; optional, since `anchor` alone implies it. */
    type?: "anchor";
    /** Existing placed anchor whose upright sill the shaft must align to. */
    anchor: string;
    /** Not admitted: the anchor sets the stop's height. */
    height?: never;
  }

  /** A tagged stop at a lift-local floor height. */
  export interface ILiftHeightStop {
    /** Selects a stop at a local height. */
    type: "height";
    /** Finite floor height above the lift placement, in metres. */
    height: number;
    /** Not admitted: the height places the stop. */
    anchor?: never;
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

  /**
   * A lift's shaft, stops and rest state. The stock car determines the
   * aperture for both door layers. Adjacent sills must be farther apart than
   * the door height for their openings to fit.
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
     * Metres between the cab floor edge and the fixed landing edge, at least
     * the cab leaf's depth of 0.03.
     *
     * @minimum 0.03
     */
    gap: number;

    /**
     * Positive landing floor depth beyond its edge, metres along local +Z.
     *
     * @exclusiveMinimum 0
     */
    landingDepth: number;

    /** The catalogue car choices. The composer owns the instance id. */
    car?: Omit<AutoMovieArchetypeElevator.IParams, "id">;
  }

  /** A generated opening anchor carrying clear section frames. */
  export interface IPassageOpeningEndpoint {
    /** Selects an opening endpoint; optional, since `opening` alone implies it. */
    readonly type?: "opening";
    /** Scoped opening anchor carrying generated clear section frames. */
    readonly opening: string;
    /** Not admitted: the opening places the endpoint. */
    readonly anchor?: never;
  }

  /** A tagged plain scenic anchor, the same mode as a bare anchor path. */
  export interface IPassageAnchorEndpoint {
    /** Selects a plain anchor endpoint. */
    readonly type: "anchor";
    /** Scoped anchor path the passage lands on. */
    readonly anchor: string;
    /** Not admitted: the anchor places the endpoint. */
    readonly opening?: never;
  }

  /** A plain scenic anchor or a generated opening with a clear section. */
  export type IPassageEndpoint =
    | string
    | IPassageAnchorEndpoint
    | IPassageOpeningEndpoint;

  /** Shared connection geometry between two scoped world anchors. */
  export interface IPassagePropsBase {
    /** First world anchor, in centreline position at its landing surface. */
    readonly from: IPassageEndpoint;
    /** Second world anchor, in centreline position at its landing surface. */
    readonly to: IPassageEndpoint;
    /** Full clear deck width, in metres. */
    readonly width: number;
    /** Required headroom in metres at a fitted opening, when stated. */
    readonly clearHeight?: number;
    /** Vertical thickness of suspended spans, in metres. Defaults to 0.18 m. */
    readonly thickness?: number;
    /** SRGB finish swatch, with neutral stone by default. */
    readonly color?: string;
  }

  /** A level bridge span. */
  export interface IPassageBridgeProps extends IPassagePropsBase {
    /** Selects a level bridge span. */
    readonly kind: "bridge";
  }

  /** A ramp span with an optional maximum slope. */
  export interface IPassageRampProps extends IPassagePropsBase {
    /** Selects a ramp span. */
    readonly kind: "ramp";
    /** Optional maximum absolute rise divided by horizontal run. */
    readonly maximumSlope?: number;
  }

  /** A stair span with a fixed number of equal rises and treads. */
  export interface IPassageStairsProps extends IPassagePropsBase {
    /** Selects a stair span. */
    readonly kind: "stairs";
    /** Number of equal rises and treads, including the top tread. */
    readonly steps: number;
  }

  /** Static span construction choices specific to the passage producer. */
  export type IPassageProps =
    | IPassageBridgeProps
    | IPassageRampProps
    | IPassageStairsProps;

  /**
   * Place typed modules and prepare the stage and runtime pieces a shot uses.
   *
   * Item keys are stable within the recipe. References address an item's origin
   * or its named anchors. Each module is called once, and the environment
   * compiler orders and computes what the modules state. Emitted arrays keep
   * source item order even when a reference is forward.
   *
   * @param recipe Named items, optional seed and optional rigid world frame.
   * @returns The stage set and space, compile runtime records, architectural
   *   records, named world frames, the support of every set piece, judged
   *   against the merged space, the other pieces, the walls furnishing
   *   relations hung pieces on and each building's own sweep at its placement
   *   height, and the clearance findings where each building opening's moving
   *   leaf meets a staged piece.
   *   A refused item is reported and left out with whatever stands on it, and
   *   the environment of the others is given beside the findings. A failed
   *   composition leaves no environment.
   */
  export function create(
    recipe: IAutoMovieEnvironmentRecipe,
  ): IAutoMovieResult<
    IAutoMovieEnvironment,
    IAutoMovieError,
    IAutoMovieEnvironment | null
  > {
    return composeEnvironment(recipe);
  }

  /**
   * Define a building from metre floor plans or an exterior footprint.
   *
   * Each placement needs a world-upright frame. Room anchors are named
   * `<level>/<room>` and openings `<level>/<opening>`, the latter with their +Z
   * pointing from the first room toward the second or outdoors.
   *
   * @param props Floor plans or an exterior shell.
   * @returns A reusable environment module. It reports a door that cannot be
   *   drawn, and placement reports plan, opening and orientation findings.
   */
  export function building(
    props: IBuildingProps,
  ): IAutoMovieEnvironmentModule<
    IAutoMovieEnvironmentBuilding | IAutoMovieEnvironmentMass
  > {
    return (
      seed?: number,
    ): ReturnType<typeof declareEnvironmentBuilding> =>
      declareEnvironmentBuilding(props, seed);
  }

  /**
   * Define a lift whose cab, door panels and stopped landings can be staged
   * together. Local +Y is up and +Z points out of the cab. The module exports
   * `<stop>` at the sill, `<stop>/approach` at the landing's outer edge and
   * `<stop>/call` on the fixed button. The cab, prop `<lift>/cab`, and each
   * landing, prop `<lift>/stops/<stop>/landing`, carry a `floor` and an
   * aperture-width `sill` surface, where `<lift>` is the placed module's scoped
   * id.
   *
   * The connector `travel` holds the cab's prismatic joint along +Y and the
   * slides of its doors, with the states `<stop>` and, with the cab's doors
   * open, `<stop>/open` for each stop. No stop is called `cab`. Each stop's
   * landing door opening states its two leaves' travel as an `operation`:
   * prismatic panels `leftDoor` and `rightDoor`, each sliding out toward its own
   * side by half the clear width, with states `closed` and `open`. The swept
   * volume and the environment's `clearance` findings read it.
   *
   * @param input The stops, the rest state and the clearances.
   * @returns A module that supplies the shaft, the cab and its landings.
   *   Placement reports findings on the dimensions, the stops and the rest
   *   state.
   */
  export function lift(
    input: ILiftProps,
  ): IAutoMovieEnvironmentModule<IAutoMovieEnvironmentLift> {
    return (seed?: number): ReturnType<typeof declareEnvironmentLift> =>
      declareEnvironmentLift(input, seed);
  }

  /**
   * Span named landing frames with a bridge, ramp or flight of stairs.
   *
   * The landing locations give the route direction and run. Adjacent flights
   * can join a shared intermediate landing, and a bridge can connect distinct
   * buildings. A constant or planar support patch per slab or step uses the
   * same upper face as its visible geometry.
   *
   * A fitted opening requires a normal approach to its clear section.
   *
   * @param props Named endpoints and the connector's physical dimensions.
   * @returns A module that supplies geometry, support and a route. When it
   *   cannot connect the endpoints, placement reports anchor, landing,
   *   alignment or flight dimension findings.
   */
  export function passage(
    props: IPassageProps,
  ): IAutoMovieEnvironmentModule<IAutoMovieEnvironmentPassage> {
    return (): ReturnType<
      IAutoMovieEnvironmentModule<IAutoMovieEnvironmentPassage>
    > => ({ success: true, value: declareEnvironmentPassage(props) });
  }

  /**
   * Offer a supplied model as a reusable environment module.
   *
   * @param input Model and optional locally authored anchors, support and prop
   *   facts.
   * @returns A definition that places those records in the scope and frame
   *   assigned by the composer.
   */
  export function model(
    input: IAutoMovieEnvironmentModel,
  ): IAutoMovieEnvironmentModule<IAutoMovieEnvironmentObject> {
    return (): ReturnType<typeof declareEnvironmentModel> =>
      declareEnvironmentModel(input);
  }

  /**
   * Create a world-aligned terrain module with named placement and route
   * frames.
   *
   * The module origin is its southwest plan corner. Resolve building elevations
   * independently before placing pads or paths at those building frames. The
   * returned support surfaces and world pieces use the same heights and area.
   * Material regions replace the parent patch within their footprints. A cut
   * excludes ground in both outputs, and still water uses its own nonwalkable
   * patch. An optional tree disk produces a compact instance recipe, and an
   * optional wood an explicit one whose trees each clear those features.
   *
   * The module exports the frames `paths/<path>/start`, `paths/<path>/end`,
   * `pads/<pad>` and `amenities/<point>`, the surfaces `ground`, `paths/<id>` and
   * `water/<id>`, and the planted sets `trees/<name>` and `woods/<name>`.
   *
   * @param recipe Extent, optional relief and features in module-local metres.
   * @returns A definition to place in a composed environment.
   */
  export function terrain(
    recipe: IAutoMovieTerrainRecipe,
  ): IAutoMovieEnvironmentModule<IAutoMovieEnvironmentTerrain> {
    return (seed?: number): ReturnType<typeof declareEnvironmentTerrain> =>
      declareEnvironmentTerrain(recipe, seed);
  }
}
