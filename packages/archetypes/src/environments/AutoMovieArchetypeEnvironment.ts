import {
  type IAutoMovieEnvironment,
  type IAutoMovieEnvironmentModel,
  type IAutoMovieEnvironmentModule,
  type IAutoMovieEnvironmentRecipe,
  type IAutoMovieMotionHumanSupportTransfer,
  type IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../architecture/AutoMovieArchetypeDoor";
import type { AutoMovieArchetypeElevator } from "../architecture/AutoMovieArchetypeElevator";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "./IAutoMovieArchetypeEnvironmentBuildingFootprint";
import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "./IAutoMovieArchetypeEnvironmentBuildingPoint";
import { createBuilding } from "./buildings/createBuilding";
import { createPassage } from "./buildings/createPassage";
import { createEnvironment } from "./internal/createEnvironment";
import { environmentModel } from "./internal/environmentModel";
import { createLift } from "./lifts/createLift";
import type { IAutoMovieEnvironmentContribution } from "@automovie/interface";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IAutoMovieTransform } from "@automovie/interface";
import { prepareTerrainGrades } from "./terrain/prepareTerrainGrades";
import type { IAutoMovieHeightRule } from "@automovie/interface";
import type { IAutoMovieSurface } from "@automovie/interface";
import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieSpace } from "@automovie/interface";
import type { IAutoMovieValidation } from "@automovie/interface";
import { AutoMovieEngineProductionValidation } from "@automovie/engine";
import type { IAutoMovieValidationFailure } from "@automovie/interface";
import type { IAutoMovieFootprint } from "@automovie/interface";
import { AutoMovieEngineSpace } from "@automovie/engine";
import type { IAutoMovieWorldRoute } from "@automovie/interface";
import { admitTerrainRoute } from "./terrain/admitTerrainRoute";
import { terrainTrees } from "./terrain/terrainTrees";
import { terrainWoods } from "./terrain/terrainWoods";
import type { IAutoMovieWorldSurface } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import { bakeTerrainHeight } from "./terrain/bakeTerrainHeight";
import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieTerrainRecipeReliefNoise } from "@automovie/interface";

/** Public operations for Auto Movie Environment. */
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
     * Optional swing, in seconds on the compiled shot clock and positive
     * degrees about the door's own hinge.
     *
     * A swing of at least 90 degrees opens the doorway when the leaf passes 90
     * degrees: from that second its threshold is walkable and, between two
     * rooms, its passage connector is open. A door without such a swing stays
     * closed, with neither.
     *
     * Every door's opening also states its leaf's travel as an `operation`: one
     * revolute panel `leaf` on the leaf element, turning from 0 to the hinge's
     * travel toward the side the door opens to, with states `closed` (0) and
     * `open` (this swing, or the hinge's travel without one), standing
     * `closed`. The swept volume and the environment's `clearance` findings
     * read it, while this swing's clip drives the leaf on screen.
     */
    readonly swing?: IBuildingDoorOpeningSwing;
  }

  /**
   * The hinged door's leaf and hardware variants a doorway accepts. The
   * building assigns its ID and kind, so a sliding door is not accepted.
   */
  export type IBuildingDoorOptions =
    | Omit<AutoMovieArchetypeDoor.ILeverParams, "id" | "kind">
    | Omit<AutoMovieArchetypeDoor.IKnobParams, "id" | "kind">
    | Omit<AutoMovieArchetypeDoor.IPlateParams, "id" | "kind">;

  /** The swing object of {@link IBuildingDoorOpening}. */
  export type IBuildingDoorOpeningSwing = {
    /** Shot-local second when the swing starts. */
    readonly from: number;
    /** Shot-local second when the swing reaches its final angle. */
    readonly to: number;
    /** Positive hinge rotation in degrees, below 180 and within travel. */
    readonly degrees: number;
  };

  /** Clear aperture with ground at its sill. */
  export interface IBuildingPassageOpening extends IBuildingOpeningBase {
    /** Selects a clear passage opening with its sill at floor level. */
    readonly kind: "passage";
    /** Not admitted: a passage has no door. */
    readonly door?: never;
    /** Not admitted: a passage has no door to swing. */
    readonly swing?: never;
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
    /** Not admitted: a window opening has no door to swing. */
    readonly swing?: never;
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

  /**
   * One commanded stopped position at a full door state, on the shot clock. The
   * doors stay closed while the cab travels between stops. At one stop the cab
   * stays still and the doors interpolate between the keyed states.
   */
  export interface ILiftKey {
    /** Finite shot-local second, strictly increasing from zero. */
    seconds: number;

    /** Key of the sill the cab reaches at this second. */
    stop: string;

    /** The two door layers' state at this second. */
    doors: "closed" | "open";
  }

  /**
   * Authorable shaft and schedule settings. The stock car determines the
   * aperture for both door layers. Adjacent sills must be farther apart than
   * the door height for their openings to fit.
   */
  export interface ILiftProps {
    /**
     * At least two named local-height or anchor constraints on one vertical
     * shaft.
     */
    stops: Readonly<Record<string, ILiftStop>>;

    /** At least two keys from time zero, in strictly increasing seconds. */
    schedule: readonly ILiftKey[];

    /**
     * Metres between the cab floor edge and the fixed landing edge, greater
     * than the cab leaf depth.
     */
    gap: number;

    /** Positive landing floor depth beyond its edge, metres along local +Z. */
    landingDepth: number;

    /** The catalogue car choices. The composer owns the instance id. */
    car?: Omit<AutoMovieArchetypeElevator.IParams, "id">;
  }

  /**
   * A prop surface selector of the support-transfer grammar: a prop subject id
   * and its surface affordance id.
   */
  export type ILiftSurface = IAutoMovieMotionHumanSupportTransfer.ISurface;

  /**
   * The foot, duration and destination station a crossing hands to the
   * support-transfer grammar unchanged.
   */
  export type ILiftTiming = Pick<
    IAutoMovieMotionHumanSupportTransfer,
    "lead" | "duration" | "landing"
  >;

  /**
   * The support-transfer input `transfer` returns: both surfaces plus the
   * crossing's foot, duration and station. Docking is left at its stationary
   * default.
   */
  export type ILiftTransfer = Pick<
    IAutoMovieMotionHumanSupportTransfer,
    "from" | "to" | "lead" | "duration" | "landing"
  >;

  /**
   * One shot-local transfer between the named landing and cab surfaces. The
   * stop and time select a docked window. The leading foot and optional
   * destination-surface coordinates use the existing support-transfer grammar.
   */
  export interface ILiftCrossing extends ILiftTiming {
    /** Scoped id of the placed lift module, including the environment name. */
    id: string;

    /** Name of the landing to cross. */
    stop: string;

    /** Whether the landing or cab supplies the entry support. */
    direction: "board" | "exit";

    /** Shot-local second at which this stationary transfer starts. */
    start: number;
  }

  /**
   * A reusable callable lift module with a boarding admission query. The same
   * schedule drives the placed lift and checks timing for a crossing of any
   * occurrence. The support-transfer law checks the actor's motion.
   */
  export interface ILiftDefinition extends IAutoMovieEnvironmentModule {
    /**
     * Turn an authored crossing into an existing support-transfer input.
     *
     * @param crossing The occurrence, stop, direction and planned interval.
     * @returns The two support selectors and existing transfer parameters.
     * @throws When the known stop is not open and docked during that interval.
     */
    transfer(crossing: ILiftCrossing): ILiftTransfer;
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
   * or its named anchors. Each module is evaluated once after its inputs
   * resolve. Emitted arrays keep source item order even when a reference is
   * forward.
   *
   * @param recipe Named items, optional seed and optional rigid world frame.
   * @returns The stage set and space, compile runtime records, architectural
   *   records, named world frames, the support of every set piece, judged
   *   against the merged space, the other pieces, the walls furnishing
   *   relations hung pieces on and each building's own sweep at its placement
   *   height, and the clearance findings where each building opening's moving
   *   leaf meets a staged piece.
   * @throws For malformed identity or placement, missing or cyclic references,
   *   conflicting emitted identities or invalid support or prop declarations.
   */
  export function create(
    recipe: IAutoMovieEnvironmentRecipe,
  ): IAutoMovieEnvironment {
    return createEnvironment(recipe);
  }

  /**
   * Prepare a placed building from metre floor plans or an exterior footprint.
   *
   * Drafts and checks its levels once. Each module placement constructs a
   * separately identified building in a world-upright frame. Room anchors are
   * named `<level>/<room>` and openings `<level>/<opening>`, with their +Z
   * pointing from the first room toward the second or outdoors.
   *
   * @param props Floor plans or an exterior shell.
   * @returns A reusable environment module.
   * @throws Error for malformed plans, unresolved openings or non-upright
   *   placements.
   */
  export function building(props: IBuildingProps): IAutoMovieEnvironmentModule {
    return createBuilding(props);
  }

  /**
   * Define a lift whose cab, door panels and stopped landings can be staged
   * together by `AutoMovieArchetypeEnvironment.create`. Local +Y is up and +Z
   * points out of the cab. The module exports `<stop>` at the sill,
   * `<stop>/approach` at the landing's outer edge and `<stop>/call` on the
   * fixed button. The cab and landing are ordinary props with `floor` and
   * aperture-width `sill` affordances. Their existing motion-transfer inputs
   * come from `transfer` for a checked open interval.
   *
   * Each stop's landing door opening states its two leaves' travel as an
   * `operation`: prismatic panels `leftDoor` and `rightDoor`, each sliding out
   * toward its own side by half the clear width, with states `closed` and
   * `open`, standing `open` only at the first key's stop when its doors are
   * open. The swept volume and the environment's `clearance` findings read it,
   * while the lift's clip drives the leaves on screen.
   *
   * @param input Lift geometry, named stops and timeline in shot-local seconds.
   * @returns A reusable environment definition and its boarding query.
   * @throws If the timeline is invalid, or on placement if the stops or shaft
   *   are not aligned.
   */
  export function lift(input: ILiftProps): ILiftDefinition {
    return createLift(input);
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
   * @returns A placed environment module supplying geometry, support and route.
   * @throws Error for missing anchors, incompatible landing heights, an oblique
   *   fitted opening or invalid flight dimensions.
   */
  export function passage(props: IPassageProps): IAutoMovieEnvironmentModule {
    return createPassage(props);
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
  ): IAutoMovieEnvironmentModule {
    return environmentModel(input);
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
   * @param recipe Extent, optional relief and features in module-local metres.
   * @returns A definition to place in a composed environment.
   */
  export function terrain(
    recipe: IAutoMovieTerrainRecipe,
  ): IAutoMovieEnvironmentModule {
    return (
      context: IAutoMovieEnvironmentModule.IContext,
    ): IAutoMovieEnvironmentContribution => {
      const origin: IAutoMovieVector3 = context.frame.translation;
      const { x, y, z, w }: IAutoMovieTransform["rotation"] =
        context.frame.rotation;
      if (x !== 0 || y !== 0 || z !== 0 || Math.abs(w) !== 1)
        throw new Error(
          `Terrain "${context.id}" must be placed without rotation in the world-aligned plan.`,
        );
      const { width, depth }: IAutoMovieTerrainRecipe.ISize = recipe.size;
      const right: number = origin.x + width;
      const far: number = origin.z + depth;
      const tolerance: number = recipe.meshTolerance ?? MESH_TOLERANCE;
      if (right <= origin.x || far <= origin.z || tolerance <= 0)
        throw new Error(
          `Terrain "${context.id}" requires a representable positive extent and mesh tolerance.`,
        );

      const base: ReturnType<typeof terrainBase> = terrainBase(context, recipe);
      const grades: ReturnType<typeof prepareTerrainGrades> =
        prepareTerrainGrades(context, recipe, base.sample);
      const rule: IAutoMovieHeightRule = terrainHeight(
        context,
        recipe,
        tolerance,
        base,
        grades,
      );
      function ring(
        points: readonly IAutoMovieTerrainRecipe.IXzPoint[],
      ): IAutoMovieVector3[] {
        return points.map(
          ({ x, z }: IAutoMovieTerrainRecipe.IXzPoint): IAutoMovieVector3 => ({
            x: origin.x + x,
            y: 0,
            z: origin.z + z,
          }),
        );
      }
      const outer: IAutoMovieVector3[] = ring([
        { x: 0, z: 0 },
        { x: width, z: 0 },
        { x: width, z: depth },
        { x: 0, z: depth },
      ]);
      const landHoles: IAutoMovieVector3[][] = [
        ...(recipe.holes ?? []).map(ring),
        ...grades.cuts,
      ];
      const inlays: IAutoMovieSurface[] = Object.entries(
        recipe.regions ?? {},
      ).map(
        ([name, region]: [
          string,
          IAutoMovieTerrainRecipe.IRegion,
        ]): IAutoMovieSurface => ({
          id: `${context.id}/regions/${name}`,
          kind: "floor",
          polygon: ring(region.outline),
          height: rule,
          color: region.color,
        }),
      );
      const water: IAutoMovieSurface[] = Object.entries(recipe.water ?? {}).map(
        ([name, feature]: [
          string,
          IAutoMovieTerrainRecipe.IWater,
        ]): IAutoMovieSurface => ({
          id: `${context.id}/water/${name}`,
          kind: "floor",
          polygon: ring(feature.outline),
          height: { kind: "constant", value: origin.y + feature.height },
          color:
            feature.color ?? AutoMovieEngineMath.srgbHexToLinearColor(WATER),
        }),
      );
      landHoles.push(
        ...water.map(
          (surface: IAutoMovieSurface): IAutoMovieVector3[] => surface.polygon,
        ),
      );
      const ground: IAutoMovieSurface = {
        id: `${context.id}/ground`,
        kind: "floor",
        polygon: outer,
        holes: [
          ...landHoles,
          ...inlays.map(
            (surface: IAutoMovieSurface): IAutoMovieVector3[] =>
              surface.polygon,
          ),
        ],
        height: rule,
        color: recipe.color ?? AutoMovieEngineMath.srgbHexToLinearColor(EARTH),
      };
      const space: IAutoMovieSpace = {
        id: context.id,
        surfaces: [ground, ...inlays, ...water],
        walkable: [
          ground.id,
          ...inlays.map((surface: IAutoMovieSurface): string => surface.id),
        ],
      };
      const validation: IAutoMovieValidation =
        AutoMovieEngineProductionValidation.validateSpace({ space });
      if (validation.success === false) {
        const failure: IAutoMovieValidationFailure["violations"][number] =
          validation.violations[0]!;
        throw new Error(
          `Terrain "${context.id}" ${failure.path}: ${failure.expected}.`,
        );
      }
      const land: IAutoMovieFootprint = AutoMovieEngineSpace.surfaceFootprint({
        ...ground,
        holes: landHoles,
      });
      const anchors: Record<string, IAutoMovieTransform> = Object.create(null);
      const routes: IAutoMovieWorldRoute[] = grades.paths.map(
        (path: IPath): IAutoMovieWorldRoute => {
          admitTerrainRoute(path, land, rule);
          anchors[`paths/${path.name}/start`] = routeEnd(path, rule, 0, 1);
          anchors[`paths/${path.name}/end`] = routeEnd(
            path,
            rule,
            path.points.length - 1,
            -1,
          );
          return {
            id: path.id,
            waypoints: path.points.map(
              ({
                x: px,
                z: pz,
              }: IAutoMovieVector3): { x: number; z: number } => ({
                x: px,
                z: pz,
              }),
            ),
            allowedFormationWidth: path.radius * 2,
          };
        },
      );
      const contains: (x: number, z: number) => boolean =
        AutoMovieEngineSpace.prepareFootprintContains(land);
      const heightAt: (x: number, z: number) => number =
        AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
      for (const [name, { x, z }] of Object.entries(recipe.amenities ?? {})) {
        const wx: number = origin.x + x;
        const wz: number = origin.z + z;
        if (!contains(wx, wz))
          throw new Error(
            `Terrain amenity "${context.id}/amenities/${name}" must rest on parcel land.`,
          );
        anchors[`amenities/${name}`] = {
          ...context.frame,
          translation: {
            x: wx,
            y: heightAt(wx, wz),
            z: wz,
          },
        };
      }
      const trees: ReturnType<typeof terrainTrees> = terrainTrees(
        context,
        recipe,
        rule,
        grades.protectedArea,
      );
      const woods: ReturnType<typeof terrainWoods> = terrainWoods(
        context,
        recipe,
        rule,
        grades.protectedArea,
      );
      return {
        anchors,
        spaces: [space],
        routes,
        surfaces: space.surfaces.flatMap(
          (surface: IAutoMovieSurface): IAutoMovieWorldSurface[] =>
            worldPieces(surface, space.walkable.includes(surface.id)),
        ),
        instanceSets: [...trees.instanceSets, ...woods.instanceSets],
        models: [...trees.models, ...woods.models],
      };
    };
  }

  /** Inputs specific to the building producer. */

  /**
   * The lift definition's authorable geometry, stop clock and crossing
   * contracts.
   */

  /** Static span construction choices specific to the passage producer. */
}

/*
 * Default coarse appearance for bare, dry ground.
 */
const EARTH: string = "#85846a";

/*
 * Default coarse appearance for still inland water.
 */
const WATER: string = "#618ca2";

/*
 * Default permitted vertical mesh error in metres.
 */
const MESH_TOLERANCE: number = 0.01;

/*
 * A placed grade path ready to check against the approved ground lattice.
 */
type IPath = ReturnType<typeof prepareTerrainGrades>["paths"][number];

/*
 * The base relief before grades: an analytic rule or a sampler with its first
 * bake pitch.
 */
interface ITerrainBase {
  /*
   * The analytic rule of level or planar relief; undefined when the relief must
   * be baked.
   */
  rule: IAutoMovieHeightRule | undefined;

  /*
   * The first bake pitch in metres the relief alone needs; infinite for an
   * analytic rule.
   */
  pitch: number;

  /*
   * The base height in world metres at a world plan point.
   */
  sample: (point: ITerrainBase.ISamplePoint) => number;

  /*
   * What the author can change when the bake's sample budget refuses this
   * relief.
   */
  advice?: string;
}

/** Named shapes of `ITerrainBase`. */
namespace ITerrainBase {
  export interface ISamplePoint {
    x: number;
    z: number;
  }
}

/*
 * Select the authoritative height and choose sufficient sampling density for
 * relief and local grades.
 */
function terrainHeight(
  context: IAutoMovieEnvironmentModule.IContext,
  recipe: IAutoMovieTerrainRecipe,
  tolerance: number,
  base: ReturnType<typeof terrainBase>,
  grades: ReturnType<typeof prepareTerrainGrades>,
): IAutoMovieHeightRule {
  if (
    base.rule !== undefined &&
    (grades.featureSize === Infinity ||
      (base.rule.kind === "constant" && grades.commonLevel === base.rule.value))
  )
    return base.rule;
  // The cell diagonal stays within the smallest hard apron or waypoint landing.
  const pitch: number = Math.min(base.pitch, grades.featureSize / Math.SQRT2);
  return bakeTerrainHeight(
    context.id,
    context.frame.translation,
    recipe.size,
    pitch,
    tolerance,
    grades.height,
    base.advice,
  );
}

/*
 * Define an analytic base without allocating the sampled relief record.
 */
function terrainBase(
  context: IAutoMovieEnvironmentModule.IContext,
  recipe: IAutoMovieTerrainRecipe,
): ITerrainBase {
  const origin: IAutoMovieVector3 = context.frame.translation;
  const relief: IAutoMovieTerrainRecipe.IRelief = recipe.relief ?? {
    kind: "level",
  };
  const base: number = origin.y + (relief.height ?? 0);
  if (relief.kind === "rolling") {
    const { amplitude, wavelength }: { amplitude: number; wavelength: number } =
      relief;
    if (amplitude <= 0 || wavelength <= 0)
      throw new Error(
        `Terrain "${context.id}" requires positive rolling amplitude and wavelength.`,
      );
    const random: ReturnType<typeof AutoMovieEngineRandom.createRandom> =
      AutoMovieEngineRandom.createRandom(
        AutoMovieEngineRandom.deriveSeed(String(context.seed ?? 0), "terrain"),
      );
    const phaseX: number = 2 * Math.PI * random.float(0);
    const phaseZ: number = 2 * Math.PI * random.float(1);
    const frequency: number = (2 * Math.PI) / wavelength;
    return {
      rule: undefined,
      // Eight samples per sinusoidal wavelength supply initial spatial resolution before the cell error check.
      pitch: wavelength / 8,
      sample: ({ x, z }: ITerrainBaseSampleProps): number =>
        base +
        amplitude *
          Math.sin(frequency * (x - origin.x) + phaseX) *
          Math.cos(frequency * (z - origin.z) + phaseZ),
    };
  }
  if (relief.kind === "noise") return noiseBase(context, relief, base);
  const rule: IAutoMovieHeightRule =
    relief.kind === "level"
      ? { kind: "constant", value: base }
      : {
          kind: "plane",
          originHeight:
            base -
            relief.slope.risePerX * origin.x -
            relief.slope.risePerZ * origin.z,
          slopeX: relief.slope.risePerX,
          slopeZ: relief.slope.risePerZ,
        };
  const height: (x: number, z: number) => number =
    AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
  return {
    rule,
    pitch: Infinity,
    sample: ({ x, z }: ITerrainBaseSamplePropsShape): number =>
      height(x, z),
  };
}

/*
 * Fractal gradient-noise relief: `base + amplitude * noise(p / wavelength)`
 * over local plan coordinates, so it never leaves the mean plus or minus the
 * amplitude, and the same environment seed reproduces it.
 */
function noiseBase(
  context: IAutoMovieEnvironmentModule.IContext,
  relief: IAutoMovieTerrainRecipeReliefNoise,
  base: number,
): ITerrainBase {
  const origin: IAutoMovieVector3 = context.frame.translation;
  const { amplitude, wavelength }: { amplitude: number; wavelength: number } =
    relief;
  const octaves: number = relief.octaves ?? 4;
  const roughness: number = relief.roughness ?? 0.5;
  if (amplitude <= 0)
    throw new Error(
      `Terrain "${context.id}" requires a positive noise amplitude: ${amplitude}.`,
    );
  if (wavelength <= 0)
    throw new Error(
      `Terrain "${context.id}" requires a positive noise wavelength: ${wavelength}.`,
    );
  if (octaves < 1 || octaves > 8)
    throw new Error(
      `Terrain "${context.id}" requires noise octaves to be an integer from 1 to 8: ${octaves}.`,
    );
  if (roughness <= 0 || roughness >= 1)
    throw new Error(
      `Terrain "${context.id}" requires noise roughness strictly between 0 and 1: ${roughness}.`,
    );
  const noise: (x: number, y: number) => number =
    AutoMovieEngineRandom.createFractalNoise2(
      AutoMovieEngineRandom.deriveSeed(String(context.seed ?? 0), "terrain"),
      octaves,
      roughness,
    );
  const finest: number = wavelength / 2 ** (octaves - 1);
  return {
    rule: undefined,
    // Eight samples per finest wavelength, the rolling relief's rule, before
    // the cell error check refines the lattice.
    pitch: finest / 8,
    sample: ({ x, z }: INoiseBaseSampleProps): number =>
      base +
      amplitude *
        noise((x - origin.x) / wavelength, (z - origin.z) / wavelength),
    advice: `Its noise relief's finest wavelength is ${finest} m: fewer octaves coarsen the first lattice, and a larger meshTolerance stops its refinement sooner.`,
  };
}

/*
 * Split only holed footprints because compact world surfaces carry one outer
 * ring each.
 */
function worldPieces(
  surface: IAutoMovieSurface,
  walkable: boolean,
): IAutoMovieWorldSurface[] {
  const polygons: IAutoMovieVector3[][] =
    (surface.holes?.length ?? 0) === 0
      ? [surface.polygon]
      : AutoMovieEngineSpace.footprintConvexPieces(
          AutoMovieEngineSpace.surfaceFootprint(surface),
        );
  return polygons.map(
    (polygon: IAutoMovieVector3[], index: number): IAutoMovieWorldSurface => ({
      id: index === 0 ? surface.id : `${surface.id}/piece/${index}`,
      polygon: polygon.map(
        ({ x, z }: IAutoMovieVector3): { x: number; z: number } => ({ x, z }),
      ),
      height: surface.height!,
      walkable,
    }),
  );
}

/*
 * A terminal frame's forward axis follows the direction of travel.
 */
function routeEnd(
  path: IPath,
  rule: IAutoMovieHeightRule,
  index: number,
  direction: number,
): IAutoMovieTransform {
  const point: IAutoMovieVector3 = path.points[index]!;
  const other: IAutoMovieVector3 = path.points[index + direction]!;
  const yaw: number =
    (Math.atan2(
      (other.x - point.x) * direction,
      (other.z - point.z) * direction,
    ) *
      180) /
    Math.PI;
  return {
    translation: {
      ...point,
      y: AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule })(
        point.x,
        point.z,
      ),
    },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}

interface ITerrainBaseSampleProps {
  x: number;
  z: number;
}

interface INoiseBaseSampleProps {
  x: number;
  z: number;
}

interface ITerrainBaseSamplePropsShape {
  x: number;
  z: number;
}
