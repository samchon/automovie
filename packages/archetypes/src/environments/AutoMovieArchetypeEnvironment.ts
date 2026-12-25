import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentStair,
  IAutoMovieEnvironmentTerrain,
} from "@automovie/interface";

import { BUILDING_FLOOR } from "../internal/environment-declaration/BUILDING_FLOOR";
import { LIFT_FINISHES } from "../internal/environment-declaration/LIFT_FINISHES";
import { declareEnvironment } from "../internal/environment-declaration/declareEnvironment";
import { declareEnvironmentBuilding } from "../internal/environment-declaration/declareEnvironmentBuilding";
import { declareEnvironmentLift } from "../internal/environment-declaration/declareEnvironmentLift";
import { declareEnvironmentModel } from "../internal/environment-declaration/declareEnvironmentModel";
import { declareEnvironmentPassage } from "../internal/environment-declaration/declareEnvironmentPassage";
import { declareTreeSpecies } from "../internal/environment-declaration/declareTreeSpecies";
import type { AutoMovieArchetypeDoor } from "../models/architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetypeElevator } from "../models/architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeWindow } from "../models/architecture/building/AutoMovieArchetypeWindow";
import type { AutoMovieArchetypeTree } from "../models/nature/AutoMovieArchetypeTree";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "./IAutoMovieArchetypeEnvironmentBuildingFootprint";
import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "./IAutoMovieArchetypeEnvironmentBuildingPoint";

/**
 * Places made of buildings, passages, lifts, ground and models.
 *
 * Compose entries in source order. The compiler resolves placement dependencies.
 */
export namespace AutoMovieArchetypeEnvironment {
  /** The room pair joined by an opening; `to` is null for outdoors. */
  export interface IBuildingOpeningBetween {
    /** First room, whose positive Z faces toward the second room or outdoors. */
    readonly from: string;
    /** Second room, or null when the opening leads outdoors. */
    readonly to: string | null;
  }

  /** A tree of the archetypes as one species of a planting. */
  export interface ITreeSpecies {
    /** The species' name within its planting; the tree's kind when absent. */
    readonly id?: string;

    /**
     * The tree every plant of the species is an instance of. A model without an
     * `id` takes the species' name.
     */
    readonly tree: AutoMovieArchetypeTree.IParams;

    /**
     * Its share among the planting's species; 1 when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly weight?: number;

    /**
     * Factor of every such tree's height and width; 1 when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly scale?: number;

    /**
     * Whether each tree turns by its own angle and stands at a height and trunk
     * of its own within its kind's bands, as far as the planting's `variation`
     * admits. Otherwise every one stands as the model does.
     */
    readonly varied: boolean;
  }

  /** Exact XZ wall segment for openings where the room pair is ambiguous. */
  export interface IBuildingOpeningEdge {
    /** First endpoint of the authored segment. */
    readonly from: IAutoMovieArchetypeEnvironmentBuildingPoint;
    /** Second endpoint of the authored segment. */
    readonly to: IAutoMovieArchetypeEnvironmentBuildingPoint;
  }

  /** Shared fields for an opening between rooms or to the outdoors. */
  export interface IBuildingOpeningBase
    extends Readonly<Pick<IAutoMovieEnvironmentOpening, "kind" | "sill" | "outline">> {
    /** Unique within this level and distinct from its room IDs. */
    readonly id: string;
    /** Room relationship selected by this opening. */
    readonly between: IBuildingOpeningBetween;
    /** Exact XZ wall segment when the room pair identifies multiple walls. */
    readonly edge?: IBuildingOpeningEdge;
    /**
     * Signed offset in metres from the selected wall's centre along its local
     * +X.
     */
    readonly offset: number;
  }

  /** A door in its frame, whose leaf turns or slides into the wall. */
  export interface IBuildingDoorOpening extends IBuildingOpeningBase {
    /** Not admitted: the filled opening takes any other door or window. */
    readonly fill?: never;
    /** Not admitted: the glazed opening takes the window. */
    readonly window?: never;
    /** Not admitted: the door's leaf sets the opening's width. */
    readonly width?: never;
    /** Not admitted: the door's leaf sets the opening's height. */
    readonly height?: never;
    /**
     * The leaf, its hardware and whether it turns or slides; the opening gives the
     * door its ID.
     */
    readonly door: IBuildingDoorOptions;
    /**
     * How far the leaf stands open, within its joint's travel: degrees about its
     * hinge, below 180, or metres into the wall. Absent, it stands closed.
     *
     * A leaf that stands clear of the doorway makes it a passage: its threshold
     * is walkable and, between two rooms, its passage connector is open. Any
     * other door has neither.
     *
     * The door's joint `leaf` opens it, whether it turns or slides. The swept
     * volume and the environment's `clearance` findings read that joint's travel.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    readonly open?: number;
  }

  /** Any door without its ID, which its opening gives. */
  export type IBuildingDoorOptions =
    | Omit<AutoMovieArchetypeDoor.ILeverParams, "id">
    | Omit<AutoMovieArchetypeDoor.IKnobParams, "id">
    | Omit<AutoMovieArchetypeDoor.IPlateParams, "id">
    | Omit<AutoMovieArchetypeDoor.ISlidingParams, "id">;

  /** An empty hole. One walks through it where its sill is 0. */
  export interface IBuildingBareOpening extends IBuildingOpeningBase {
    /** Not admitted: the filled opening takes any other door or window. */
    readonly fill?: never;
    /** Not admitted: the glazed opening takes the window. */
    readonly window?: never;
    /** Not admitted: the door opening takes the door. */
    readonly door?: never;
    /** Not admitted: an empty hole has no leaf to stand open. */
    readonly open?: never;
    /** Clear opening width in metres. */
    readonly width: number;
    /** Clear opening height in metres. */
    readonly height: number;
  }

  /** A window in its frame, whose sash turns or slides. */
  export interface IBuildingGlazedOpening extends IBuildingOpeningBase {
    /** Not admitted: the filled opening takes any other door or window. */
    readonly fill?: never;
    /** Not admitted: a window opening has no door. */
    readonly door?: never;
    /** Not admitted: the window's frame sets the opening's width. */
    readonly width?: never;
    /** Not admitted: the window's frame sets the opening's height. */
    readonly height?: never;
    /**
     * The window, without its ID and its sill's height, which the opening gives.
     * The hole is as large as its frame, and the frame as deep as the wall unless
     * the window's own `build` states another depth.
     */
    readonly window: Omit<AutoMovieArchetypeWindow.IParams, "id" | "sillHeight">;
    /**
     * How far the sash stands open, within its travel: degrees for a casement,
     * metres for one that slides. Absent, it stands closed.
     *
     * @exclusiveMinimum 0
     */
    readonly open?: number;
  }

  /**
   * Any other door, gate or window in its frame, such as a pair of swing doors, a
   * folding or a revolving door, a shop's glass front or the author's own model.
   */
  export interface IBuildingFilledOpening extends IBuildingOpeningBase {
    /** Not admitted: `fill` states the door. */
    readonly door?: never;
    /** Not admitted: `fill` states the window. */
    readonly window?: never;
    /** Not admitted: the frame sets the opening's width. */
    readonly width?: never;
    /** Not admitted: the frame sets the opening's height. */
    readonly height?: never;
    /** Not admitted: `fill` states how far each joint stands open. */
    readonly open?: never;
    /** The model with its frame, the place that a body passes and the joints that open it. */
    readonly fill: IAutoMovieEnvironmentOpeningFillModel;
  }

  /**
   * An opening by what fills it: a `door`, a `window`, any other model as `fill`,
   * or nothing, for which its `width` and `height` are stated. Its `kind` is only
   * its name in the building's record.
   */
  export type IBuildingOpening =
    | IBuildingDoorOpening
    | IBuildingGlazedOpening
    | IBuildingFilledOpening
    | IBuildingBareOpening;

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

    /** Named regions, with at least one room. */
    readonly rooms: Readonly<
      Record<string, IAutoMovieArchetypeEnvironmentBuildingFootprint>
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
    /** Levels in bottom-to-top order with nonoverlapping vertical interiors. */
    readonly levels: readonly IBuildingLevel[];
    /** Wall thickness in metres, centred on each plan edge. */
    readonly wallThickness: number;
    /** Floor and top-slab thickness in metres. */
    readonly slabThickness: number;
    /** The floors; {@link FLOOR} when absent. */
    readonly floor?: IAutoMovieEnvironmentFinish;
    /** Interior stairs; their footprints are cut into the adjoining slabs. */
    readonly stairs?: readonly IAutoMovieEnvironmentStair[];
  }

  /** The floors of a building whose author states none, authored. */
  export const FLOOR: Readonly<IAutoMovieEnvironmentFinish> = BUILDING_FLOOR;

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
    /** The door over which one leaves the car there; the front one when absent. */
    side?: "front" | "rear";
  }

  /** A tagged stop at a lift-local floor height. */
  export interface ILiftHeightStop {
    /** Selects a stop at a local height. */
    type: "height";
    /** Finite floor height above the lift placement, in metres. */
    height: number;
    /** Not admitted: the height places the stop. */
    anchor?: never;
    /** The door over which one leaves the car there; the front one when absent. */
    side?: "front" | "rear";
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
     * Metres above and below a stop within which the car's doors still move those of the
     * landing, wholly over the nearer half. 0.35 when absent, the most that EN 81-20 allows.
     *
     * @exclusiveMinimum 0
     */
    unlocking?: number;

    /** The shaft's and the landings' own sizes and faces. */
    build?: ILiftBuild;

    /** The catalogue car choices. The composer owns the instance id. */
    car: Omit<AutoMovieArchetypeElevator.IParams, "id" | "location">;
  }

  /**
   * What a lift stands in. Each length is as thick as the car's `wall` when absent,
   * and the faces are those of {@link LIFT}.
   */
  export interface ILiftBuild {
    /** Thickness of the shaft's walls, metres. */
    wall?: number;

    /** Depth of the shaft below the lowest stop, metres. */
    pit?: number;

    /** Height of the shaft above the car at the highest stop, metres. */
    overhead?: number;

    /** Thickness of each landing's floor, metres. */
    slab?: number;

    /** The shaft's faces. */
    shaft?: IAutoMovieEnvironmentFinish;

    /** The landings' faces. */
    landing?: IAutoMovieEnvironmentFinish;
  }

  /** The faces of a lift whose author states none, authored. */
  export const LIFT: Readonly<Required<Pick<ILiftBuild, "shaft" | "landing">>> =
    LIFT_FINISHES;

  /** A generated opening anchor carrying clear section frames. */
  export interface IPassageOpeningEndpoint {
    /** Selects an opening endpoint; optional, since `opening` alone implies it. */
    readonly type?: "opening";
    /** Scoped opening anchor carrying generated clear section frames. */
    readonly opening: IAutoMovieEnvironmentPassage["from"];
    /** Not admitted: the opening places the endpoint. */
    readonly anchor?: never;
  }

  /** A tagged plain scenic anchor, the same mode as a bare anchor path. */
  export interface IPassageAnchorEndpoint {
    /** Selects a plain anchor endpoint. */
    readonly type: "anchor";
    /** Scoped anchor path the passage lands on. */
    readonly anchor: IAutoMovieEnvironmentPassage["from"];
    /** Not admitted: the anchor places the endpoint. */
    readonly opening?: never;
  }

  /** A plain scenic anchor or a generated opening with a clear section. */
  export type IPassageEndpoint =
    | IAutoMovieEnvironmentPassage["from"]
    | IPassageAnchorEndpoint
    | IPassageOpeningEndpoint;

  /** A walkable span between two scoped world anchors, over any further ones. */
  export interface IPassageProps
    extends Readonly<Pick<IAutoMovieEnvironmentPassage, "form" | "over" | "direction">> {
    /** First world anchor, in centreline position at its landing surface. */
    readonly from: IPassageEndpoint;
    /** Second world anchor, in centreline position at its landing surface. */
    readonly to: IPassageEndpoint;
    /** Full clear deck width, in metres. */
    readonly width: number;
    /** Required headroom in metres at a fitted opening, when stated. */
    readonly clearHeight?: number;
    /** SRGB finish swatch. */
    readonly color: string;
    /**
     * What else the span looks like and is made of. Without a material it is dull
     * and no metal where this states nothing.
     */
    readonly finish?: Omit<IAutoMovieEnvironmentFinish, "color">;
  }

  /**
   * Rise for each metre of the ground beside a graded area at the steepest cut
   * (J106.1) and fill (J107.6), "one unit vertical in two units horizontal",
   * that the International Building Code 2024, Appendix J, takes without a
   * geotechnical report
   * (https://up.codes/viewer/utah/ibc-2024/chapter/J/grading).
   */
  export const GRADED_SLOPE: number = 0.5;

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
   * @param props Floor plans and stairs.
   * @param seed Explicit shared door seed. Omit to inherit distinct environment streams.
   * @returns The building's declaration. The compiler validates its openings.
   */
  export function building(
    location: IAutoMovieCompilerLocation | undefined,
    props: IBuildingProps,
    seed?: number,
  ): ReturnType<typeof declareEnvironmentBuilding> {
    return declareEnvironmentBuilding(location, props, seed);
  }

  /**
   * Define a lift whose cab, door panels and stopped landings can be staged
   * together. Local +Y is up and +Z points out of the cab. The declaration
   * exports `stops/<stop>` at the sill, `stops/<stop>/approach` at the landing's
   * outer edge and `stops/<stop>/call` on the fixed button. The cab, prop
   * `<lift>/cab`, and each landing, prop `<lift>/stops/<stop>/landing`, carry a
   * `inside` and an aperture-width `sillEdge` surface, where `<lift>` is the placed
   * entry's scoped id.
   *
   * The connector `travel` joins the neighbouring stops. The joints of each stop's
   * landing door, such as `leftDoor` and `rightDoor`, slide each leaf out toward its
   * own side until it clears the door. The swept volume and the environment's
   * `clearance` findings read those joints. By the `couplings` of the declaration they
   * follow the car's doors while the car stands at the stop, so a state or an act moves only
   * the car and its doors.
   *
   * @param input The stops, the rest state and the clearances.
   * @param seed Draws what the car leaves free.
   * @returns The lift declaration, or the findings of an elevator that cannot be
   *   drawn. Placement reports findings on the dimensions, the stops and the
   *   rest state.
   */
  export function lift(
    location: IAutoMovieCompilerLocation | undefined,
    input: ILiftProps,
    seed: number,
  ): ReturnType<typeof declareEnvironmentLift> {
    return declareEnvironmentLift(location, input, seed);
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
   * @returns The passage declaration for geometry, support and a route. When it
   *   cannot connect the endpoints, placement reports anchor, landing,
   *   alignment or flight dimension findings.
   */
  export function passage(props: IPassageProps): IAutoMovieEnvironmentPassage {
    return declareEnvironmentPassage(props);
  }

  /**
   * Declare a supplied model as an environment object.
   *
   * @param input Model and optional locally authored anchors, support and prop
   *   facts.
   * @returns The object with its local rigid anchors.
   */
  export function model(
    input: Omit<IAutoMovieEnvironmentObject, "type">,
  ): ReturnType<typeof declareEnvironmentModel> {
    return declareEnvironmentModel(input);
  }

  /**
   * Declare a world-aligned terrain with named placement and route frames.
   *
   * The declaration origin is its southwest plan corner. Resolve building
   * elevations independently before placing pads or paths at those building
   * frames. The returned support surfaces and world pieces use the same heights
   * and area. Material regions replace the parent patch within their footprints.
   * An open pad excludes ground in both outputs, and still water uses its own
   * nonwalkable patch. A planting takes any plant model, and {@link tree} states
   * a tree of the archetypes.
   *
   * The declaration publishes the frames `paths/<path>/start`,
   * `paths/<path>/end`, `pads/<pad>` and `amenities/<point>`, the surfaces
   * `ground`, `paths/<id>` and `water/<id>`, and each planting's set under its
   * own identifier.
   *
   * @param input Extent, relief and features in terrain-local metres.
   * @returns The terrain declaration.
   */
  export function terrain(
    input: Omit<IAutoMovieEnvironmentTerrain, "type">,
  ): IAutoMovieEnvironmentTerrain {
    return { type: "terrain", ...input };
  }

  /**
   * State a tree of the archetypes as a species of a terrain's planting.
   *
   * @param input The tree, its share and whether its plants differ.
   * @param seed Draws what the tree leaves free.
   * @returns The species, its trunk as wide as at breast height.
   */
  export function tree(
    input: ITreeSpecies,
    seed?: number,
  ): IAutoMovieEnvironmentSpecies {
    return declareTreeSpecies(input, seed);
  }
}
