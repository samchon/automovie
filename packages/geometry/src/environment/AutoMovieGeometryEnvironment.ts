import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieGeometryError,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieRouteError,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieStagingBody,
  IAutoMovieSurface,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { applyEnvironmentChoices } from "../internal/environment-runtime/applyEnvironmentChoices";
import { environmentGround } from "../internal/environment-runtime/environmentGround";
import { environmentSight } from "../internal/environment-runtime/environmentSight";
import * as evaluateWallReleaseModule from "../internal/environment-runtime/evaluateWallRelease";
import { installEnvironment } from "../internal/environment-runtime/installEnvironment";
import * as joinEnvironmentLinksModule from "../internal/environment-runtime/joinEnvironmentLinks";
import * as prepareJoinedEnvironmentLinksModule from "../internal/environment-runtime/prepareJoinedEnvironmentLinks";
import { loadedDeckGround } from "../internal/environment-runtime/loadedDeckGround";
import { measureRoomAcoustics } from "../internal/environment-runtime/measureRoomAcoustics";
import * as orderRidingPlacesModule from "../internal/environment-runtime/orderRidingPlaces";
import * as planLinkRouteModule from "../internal/environment-runtime/planLinkRoute";
import * as poseRidingPlacesModule from "../internal/environment-runtime/poseRidingPlaces";
import * as prepareEnvironmentAirModule from "../internal/environment-runtime/prepareEnvironmentAir";
import * as prepareHollowedMatterModule from "../internal/environment-runtime/prepareHollowedMatter";
import * as prepareLinkRouteGraphModule from "../internal/environment-runtime/prepareLinkRouteGraph";
import * as prepareOccurrenceIndexModule from "../internal/environment-runtime/prepareOccurrenceIndex";
import * as preparePlacementIterationsModule from "../internal/environment-runtime/preparePlacementIterations";
import * as prepareRoomLocatorModule from "../internal/environment-runtime/prepareRoomLocator";
import * as prepareWaterQueryModule from "../internal/environment-runtime/prepareWaterQuery";
import * as reconcileTerrainBordersModule from "../internal/environment-runtime/reconcileTerrainBorders";
import { resolveEnvironmentCoupling } from "../internal/environment-runtime/resolveEnvironmentCoupling";
import * as resolveSpaceStationsModule from "../internal/environment-runtime/resolveSpaceStations";
import * as roomOfPointModule from "../internal/environment-runtime/roomOfPoint";
import type * as joinedGraph from "../internal/environment-runtime/IJoinedRouteGraph";
import * as routeJoinedSpacesModule from "../internal/environment-runtime/routeJoinedSpaces";
import * as bindPartSpaceQuantitiesModule from "../internal/part-model/bindPartSpaceQuantities";
import * as expandPartSpaceRepeatModule from "../internal/part-model/expandPartSpaceRepeat";
import * as prepareReplacementPathsModule from "../internal/part-model/prepareReplacementPaths";
import { resolveOccurrencePathForReplacement } from "../internal/part-model/resolveOccurrencePathForReplacement";
import { digestPlainContent } from "../internal/plain-content/digestPlainContent";
import { askRoute } from "../internal/route-plan/askRoute";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /**
   * Read repeat ordinals for resolved occurrence paths in one space revision.
   *
   * For a child space, pass a mutable path to append the authored steps from
   * the root to its definition, including any keyed replacement.
   */
  export function preparePlacementIterations(
    root: IAutoMoviePartSpace,
  ): (path: readonly string[], source?: (string | number)[]) => number[] {
    return preparePlacementIterationsModule.preparePlacementIterations(root);
  }

  /**
   * Resolve staged placements against one immutable space revision.
   *
   * Prepare a new reader after editing the space or its placements. Without
   * a space or repeat selections the authored path passes through unchanged.
   */
  export function prepareReplacementPaths(
    space: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace> | undefined,
  ): (placement: IAutoMovieStagingBody.IPlacement) => readonly string[] {
    return prepareReplacementPathsModule.prepareReplacementPaths(
      space,
      AutoMovieGeometryEnvironment.expandPartSpaceRepeat,
    );
  }

  /** Expand a replacement's repeat ordinals into literal occurrence names. */
  export function replacementPath(
    placement: IAutoMovieStagingBody.IPlacement,
    space?: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace>,
  ): readonly string[] {
    return resolveOccurrencePathForReplacement(
      placement,
      AutoMovieGeometryEnvironment.expandPartSpaceRepeat,
      space,
    );
  }

  /**
   * Apply resolved choices to one layout in an environment.
   *
   * An empty path selects the root. A repeated child needs a literal member key.
   * An absent layout leaves the declaration unchanged.
   */
  export function applyChoices(
    ...args: Parameters<typeof applyEnvironmentChoices>
  ): ReturnType<typeof applyEnvironmentChoices> {
    return applyEnvironmentChoices(...args);
  }

  /**
   * Install the environment family in the owning compiler's registry, accepting optional registered content kinds (#8827)
   * and the law by which stated waves run. Without that law a route through moving water has no known depth.
   */
  export function install(
    ...args: Parameters<typeof installEnvironment>
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(...args);
  }

  /**
   * Evaluate demanded visibility relations through portal-clipped openings.
   * Performs zero visibility work when `demands` is empty.
   */
  export function evaluateSights(
    props: environmentSight.IProps,
  ): readonly environmentSight.IAnswer[] {
    return environmentSight(props);
  }

  /**
   * Check a piecewise-linear camera path against a backdrop's minimum viewing
   * distance using exact analytical segment-to-AABB distance intervals.
   */
  export function checkBackdropDistance(
    props: Parameters<typeof environmentSight.checkBackdropDistance>[0],
  ): ReturnType<typeof environmentSight.checkBackdropDistance> {
    return environmentSight.checkBackdropDistance(props);
  }

  /**
   * Evaluate a space hierarchy's named quantities (`draw`, `values`, `bindings`, `seed`)
   * and bind expressions across `layout`, `places`, `openings`, `ways`, and `children`.
   * Pure and idempotent on already-bound spaces.
   */
  export function bindPartSpaceQuantities(
    space: Parameters<typeof bindPartSpaceQuantitiesModule.bindPartSpaceQuantities>[0],
    options?: Parameters<typeof bindPartSpaceQuantitiesModule.bindPartSpaceQuantities>[1],
  ): ReturnType<typeof bindPartSpaceQuantitiesModule.bindPartSpaceQuantities> {
    return bindPartSpaceQuantitiesModule.bindPartSpaceQuantities(space, options);
  }

  /**
   * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
   * applying F24 count validation and `floor(length / spacing)` span sizing.
   * Compact mode also returns the count and prefix of generated members,
   * deferring enumeration until the caller requests the whole key array.
   */
  export function expandPartSpaceRepeat(
    repeat: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace.IChildRepeat>,
    sourcePath: readonly (string | number)[] = [],
    mode: "all" | "compact" = "all",
  ): {
    readonly keys: readonly string[];
    readonly generated?: { readonly count: number; readonly prefix: string };
    readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  } {
    return expandPartSpaceRepeatModule.expandPartSpaceRepeat(repeat, sourcePath, mode);
  }

  /**
   * Build walkable ground and route consumers from a neutral loaded deck spine
   * (ordered 3D world nodes such as a settled bridge deck) without importing any
   * physics solver. Preserves usable bays alongside indexed findings when any bay
   * is degenerate.
   */
  export function prepareLoadedDeck(props: {
    readonly entryId: string;
    readonly spaceId: string;
    readonly width: number;
    readonly nodes: readonly IAutoMovieVector3[];
    readonly material?: IAutoMovieSurface["material"];
    readonly depth?: number;
  }): IAutoMovieResult<
    ILoadedDeckReader,
    IAutoMovieGeometryError,
    ILoadedDeckReader | null
  > {
    const built = loadedDeckGround({ ...props, digest: digestPlainContent });
    if (!built.success && built.value === null) {
      return { success: false, value: null, errors: built.errors };
    }
    const deck: loadedDeckGround.IValue = built.value!;
    const sample = environmentGround(deck.patches, new Set([props.spaceId]));
    const value: ILoadedDeckReader = {
      get shapes(): readonly IAutoMovieEnvironmentCollisionShape[] {
        return deck.shapes;
      },
      ground: (point) => sample(point),
      route: ({ obstacles, ...rest }) =>
        askRoute({
          ...rest,
          scene: obstacles && obstacles.length > 0 ? [...deck.shapes, ...obstacles] : deck.shapes,
        }),
    };
    return built.success
      ? { success: true, value }
      : { success: false, value, errors: built.errors };
  }

  /** Walkable ground and route consumers over a neutral loaded deck spine. */
  export interface ILoadedDeckReader {
    /** One ground solid for each usable bay, built at the first read. */
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    /**
     * Sample the prepared deck ground surface at one world point.
     */
    readonly ground: (
      point: IAutoMovieEnvironmentGround.IPoint,
    ) => IAutoMovieEnvironmentGround | null;
    /**
     * Plan a route over the deck's prepared collision shapes plus optional obstacles.
     */
    readonly route: (
      request: Omit<IAutoMovieRoutePlan.IProps, "scene"> & {
        readonly obstacles?: readonly IAutoMovieEnvironmentCollisionShape[];
      },
    ) => IAutoMovieResult<
      IAutoMovieRoutePlan.IRoute,
      IAutoMovieGeometryError | IAutoMovieRouteError,
      IAutoMovieRoutePlan.IRoute | null
    >;
  }

  /**
   * Prepare portal and support-partitioned outgoing link indices once for a route graph so
   * repeated `planLinkRoute` queries on an unchanged graph perform zero re-indexing.
   */
  export function prepareLinkRouteGraph(
    graph: IAutoMovieEnvironmentRouteGraph,
  ): IPreparedLinkRouteGraph {
    return prepareLinkRouteGraphModule.prepareLinkRouteGraph(graph);
  }

  /** Once-prepared link-route graph handle accepted by `planLinkRoute`. */
  export interface IPreparedLinkRouteGraph {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
  }

  /** Certified lower and upper water depth bounds in metres across a section or time interval. */
  export interface IFluidDepthBounds {
    readonly lower: number;
    readonly upper: number;
  }

  /** Scalar or interval-bounded fluid depth reading for route admission. */
  export type FluidDepthReading = number | IFluidDepthBounds | null;

  /**
   * Route a body through a compiled environment route graph using its physical travel
   * manners (floor, holds, fluid, carrier, none) without opening non-floor links for
   * walking-only bodies.
   */
  export function planLinkRoute(
    props: IPlanLinkRouteProps,
  ): IAutoMovieResult<ILinkRoute, ILinkRouteError, ILinkRoute | null> {
    return planLinkRouteModule.planLinkRoute(props);
  }

  /** Request to route a body over an environment route graph by physical manner limits. */
  export interface IPlanLinkRouteProps {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    /** Optional once-prepared handle from `prepareLinkRouteGraph(graph)` to skip repeated indexing. */
    readonly prepared?: IPreparedLinkRouteGraph;
    readonly from: string;
    readonly to: string;
    readonly body: IAutoMovieRoutePlan.IBody;
    /**
     * Caller-supplied world position lookup for a placed part's contact site on `"holds"` sections.
     */
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    /**
     * Caller-supplied fluid depth lookup (scalar or certified `[lower, upper]` interval) for a route section.
     */
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => FluidDepthReading;
    /**
     * Optional observer notified whenever strict search inspects a route link.
     */
    readonly onLinkOpened?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => void;
  }

  /** One traversed link piece of a graph route, holding no pose and no time. */
  export interface ILinkRoutePiece {
    readonly connectorId: string;
    readonly from: string;
    readonly to: string;
    readonly length: number;
    readonly support: IAutoMovieRouteManner.Support;
    readonly manner?: string;
    readonly holds?: readonly IAutoMovieVector3[];
  }

  /** Solved route over graph links. */
  export interface ILinkRoute {
    readonly pieces: readonly ILinkRoutePiece[];
    readonly length: number;
  }

  /** Category of physical limit or missing capability that blocked a graph route. */
  export type LinkRouteErrorKind =
    | "missing-manner"
    | "headroom"
    | "width"
    | "slope"
    | "step"
    | "gap"
    | "turning"
    | "hold-reach"
    | "unsupported-span"
    | "depth"
    | "missing-site"
    /** No admissible path has a total length representable in binary64 metres. */
    | "length"
    | "disconnected";

  /** Physical limit or missing capability that blocked a graph route. */
  export interface ILinkRouteError extends IAutoMovieErrorBase<"route", LinkRouteErrorKind> {
    readonly connectorId: string | null;
    readonly support: IAutoMovieRouteManner.Support | null;
    readonly manner: string | null;
    readonly measured: number | null;
    readonly bound: number | null;
  }

  /** One unclosed side of an enclosed region, carrying its open width in metres. */
  export interface IRoomOpenSide {
    readonly id: string;
    readonly width: number;
    readonly outline?: readonly IAutoMovieVector3[];
  }

  /** Geometric room measures exported for acoustic decay consumers (#8812 / #8835). */
  export interface IRoomAcousticsSummary {
    readonly enclosed: boolean;
    readonly volumeCubicMeters: number;
    readonly surfaceSquareMeters: number;
    readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
    readonly openSides: readonly IRoomOpenSide[];
  }

  /** Public region descriptor accepted by `roomOfPoint` (#8812 / #8835). */
  export interface IRoomRegionDescriptor {
    readonly spaceId: string;
    readonly path: readonly [string, ...string[]];
    readonly inside?: readonly [string, ...string[]] | null;
    readonly bounds: IAutoMovieWorldBounds;
    readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
    readonly openSides?: readonly IRoomOpenSide[];
  }

  /**
   * Measure enclosed volume (m³) and total interior surface area (m²) from inward-facing
   * room or enclosed-region faces (#8812 / #8835).
   */
  export function measureRoomFacesVolume(
    faces: readonly IAutoMovieEnvironmentRoomFace[],
    openSides: readonly IRoomOpenSide[] = [],
  ): IRoomAcousticsSummary {
    return measureRoomAcoustics(faces, openSides);
  }

  /** Prepared room locator answering point-containment and room acoustics without recomputing geometry per probe (#8812 / #8835). */
  export interface IRoomLocator {
    /**
     * Query which prepared region contains a world point using the prepared BVH.
     */
    readonly at: (
      point: IAutoMovieVector3,
    ) => { readonly spaceId: string; readonly enclosed: boolean } | null;
    /**
     * Read precomputed enclosed volume, surface area, faces, and open sides for one prepared region id.
     */
    readonly measure: (spaceId: string) => IRoomAcousticsSummary | null;
  }

  /**
   * Prepare room bounds, volumes, surface areas and a spatial BVH once for repeated
   * acoustic and point-containment queries across N sound events (#8812 / #8835).
   */
  export function prepareRoomLocator(
    regions: readonly IRoomRegionDescriptor[],
    onRegionPrepared?: (spaceId: string) => void,
  ): IRoomLocator {
    return prepareRoomLocatorModule.prepareRoomLocator(regions, onRegionPrepared) as IRoomLocator;
  }

  /**
   * Resolve which compiled room or enclosed region contains a world-space point (#8812 / #8835).
   *
   * Inner `inside` regions take precedence over enclosing regions; undeclared overlaps
   * resolve to the earliest declared region.
   */
  export function roomOfPoint(
    regions: readonly IRoomRegionDescriptor[],
    point: IAutoMovieVector3,
  ): { readonly spaceId: string; readonly enclosed: boolean } | null {
    return roomOfPointModule.roomOfPoint(regions, point);
  }

  /** One place node in a riding-place hierarchy (#8811). */
  export interface IRidingPlaceNode {
    readonly id: string;
    readonly parent: string | null;
    readonly part: readonly [string, ...string[]] | null;
    readonly port: string | null;
    readonly restOffset: IAutoMovieRigidTransform;
  }

  /** Topologically ordered riding-place tree and cycle report (#8811). */
  export interface IRidingPlaceOrder {
    readonly order: readonly IRidingPlaceNode[];
    readonly cycles: readonly (readonly string[])[];
    readonly errors: readonly string[];
  }

  /**
   * Order riding places parent-before-child and report dependency cycles while
   * keeping outside places intact (#8811).
   */
  export function orderRidingPlaces(
    nodes: readonly IRidingPlaceNode[],
  ): IRidingPlaceOrder {
    const tree = orderRidingPlacesModule.orderRidingPlaces(nodes);
    return {
      order: tree.order,
      cycles: tree.cycles,
      errors: tree.faults.map((f) => f.message),
    };
  }

  /**
   * Carrier frame returned for one riding link at an instant: either relative
   * to `parentWorld`, or already in world coordinates when `absolute` is `true` (#8811).
   */
  export type RidingPlaceCarrierFrame =
    | IAutoMovieRigidTransform
    | { readonly frame: IAutoMovieRigidTransform; readonly absolute: true };

  /**
   * Compose world frames for an ordered riding-place tree at one instant,
   * applying each riding link's frame exactly once (#8811).
   */
  export function poseRidingPlaces(
    order: readonly IRidingPlaceNode[],
    partFrameAtInstant: (
      node: IRidingPlaceNode,
      parentWorld: IAutoMovieRigidTransform,
    ) => RidingPlaceCarrierFrame,
    onFrameComposed?: (placeId: string) => void,
  ): ReadonlyMap<string, IAutoMovieRigidTransform> {
    return poseRidingPlacesModule.poseRidingPlaces(
      { order, cycles: [], faults: [] },
      partFrameAtInstant,
      onFrameComposed,
    );
  }

  /** One separately declared space occurrence participating in a joined route graph (#8813). */
  export interface IJoinedSpaceOccurrence {
    readonly occurrenceId: string;
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    readonly frame?: IAutoMovieRigidTransform;
  }

  /** Declared inter-space link between two occurrence portals or moving part ports (#8813). */
  export interface IJoinedLinkDeclaration {
    readonly id: string;
    /** Nominal uninterrupted crossing time for the entire link, in seconds. */
    readonly duration?: number;
    readonly support?: IAutoMovieRouteManner.Support;
    readonly fromOccurrence: string;
    readonly fromPortal: string;
    readonly toOccurrence: string;
    readonly toPortal: string;
    readonly reach?: number;
    readonly control?: { readonly name: string; readonly min: number; readonly max: number };
    readonly direction?: "from-to" | "to-from" | "both";
    readonly width?: number;
    readonly height?: number | null;
  }

  /** Reason a link or joined route was refused at the asked instant (#8813). */
  export interface IJoinedLinkRefusal {
    /** Empty for a route length overflow, which has no single responsible link. */
    readonly linkId: string;
    readonly kind: "length" | "missing-port" | "reach" | "control" | "sill" | "width" | "height" | "gap" | "one-way";
    readonly measured: number | null;
    readonly limit: number | null;
    readonly message: string;
  }

  /** Instant state callbacks for evaluating declared inter-space links (#8813). */
  export interface IJoinedLinkState {
    /**
     * Caller-supplied world frame lookup for one occurrence portal or moving part port at the queried instant.
     */
    readonly portFrame: (
      occurrenceId: string,
      portalId: string,
    ) => IAutoMovieRigidTransform | undefined;
    /**
     * Caller-supplied scalar control value lookup (e.g. door openness) for gated inter-space links.
     */
    readonly controlValue?: (name: string) => number | undefined;
  }

  /** Route result across a joined instant graph (#8813). */
  export interface IJoinedRouteResult {
    readonly reachable: boolean;
    readonly portals: readonly string[];
    readonly connectors: readonly string[];
    readonly length: number;
    readonly edgesRead: number;
    readonly refusals: readonly IJoinedLinkRefusal[];
  }

  /** Joined route graph at one instant across separately declared spaces (#8813). */
  export interface IJoinedRouteAnswer {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    readonly refusals: readonly IJoinedLinkRefusal[];
    /**
     * Route between two qualified portals on this instant's joined route graph.
     */
    readonly route: (from: string, to: string) => IJoinedRouteResult;
  }

  /** Once-prepared qualified adjacency across separately declared spaces (#8813). */
  export type IJoinedRouteGraph = joinedGraph.IJoinedRouteGraph;

  /** Route through an indexed graph, including its active inter-space links. */
  export function routeJoinedSpaces(
    props: Parameters<typeof routeJoinedSpacesModule.routeJoinedSpaces>[0],
  ): ReturnType<typeof routeJoinedSpacesModule.routeJoinedSpaces> {
    return routeJoinedSpacesModule.routeJoinedSpaces(props);
  }

  /** Prepared qualified adjacency and instant queries. */
  export interface IPreparedJoinedEnvironmentLinks {
    /** Resolve a literal declared pair, including inactive moving endpoints. */
    readonly portalId: (occurrenceId: string, portalId: string) => string | undefined;
    /** Whether a legacy spelling names more than one pair in this preparation. */
    readonly isAmbiguousPortalId: (id: string) => boolean;
    /** Read the demanded components without evaluating unrelated inter-space links. */
    readonly graphAt: (props: {
      readonly from: string;
      readonly to: string;
      readonly state: IJoinedLinkState;
    }) => IJoinedRouteGraph;
    /**
     * Evaluate all declared inter-space links at one instant without rebuilding static space adjacency.
     */
    readonly at: (state: IJoinedLinkState) => IJoinedRouteAnswer;
    /**
     * Route between two qualified portals at one instant, evaluating only demanded
     * component links unless `includeGlobalRefusals` is `true`.
     */
    readonly routeAt: (props: {
      readonly from: string;
      readonly to: string;
      readonly state: IJoinedLinkState;
      readonly includeGlobalRefusals?: boolean;
    }) => IJoinedRouteResult;
  }

  /**
   * Prepare qualified portals, internal links, and static portal-component adjacency
   * once for separately declared used space occurrences (#8813).
   */
  export function prepareJoinedEnvironmentLinks(props: {
    readonly spaces: readonly IJoinedSpaceOccurrence[];
    readonly links: readonly IJoinedLinkDeclaration[];
    readonly body?: {
      readonly width: number;
      readonly height: number;
      readonly maxStepHeight?: number;
      readonly maxGap?: number;
    };
  }): IPreparedJoinedEnvironmentLinks {
    const prepared = prepareJoinedEnvironmentLinksModule.prepareJoinedEnvironmentLinks(props);
    return {
      portalId: prepared.portalId,
      isAmbiguousPortalId: prepared.isAmbiguousPortalId,
      at: (state) => {
        const joined = prepared.at(state);
        return {
          graph: joined.graph,
          refusals: joined.refusals,
          route: (from, to) => routeJoinedSpaces({ joined, from, to }),
        };
      },
      graphAt: (routeProps) => prepared.graphAt(routeProps),
      routeAt: (routeProps) => prepared.routeAt(routeProps),
    };
  }

  /**
   * Join route graphs of separately declared used space occurrences at one instant
   * and prepare O(local) route queries across them (#8813).
   */
  export function joinEnvironmentLinks(props: {
    readonly spaces: readonly IJoinedSpaceOccurrence[];
    readonly links: readonly IJoinedLinkDeclaration[];
    readonly state: IJoinedLinkState;
    readonly body?: {
      readonly width: number;
      readonly height: number;
      readonly maxStepHeight?: number;
      readonly maxGap?: number;
    };
  }): IJoinedRouteAnswer {
    const joined = joinEnvironmentLinksModule.joinEnvironmentLinks(props);
    return {
      graph: joined.graph,
      refusals: joined.refusals,
      route: (from, to) => routeJoinedSpaces({ joined, from, to }),
    };
  }

  /**
   * Resolve declared station `approach`, `use`, and `leave` sites and clear-area solid
   * overlaps in one frame evaluation per station without moving any solid (#8809).
   */
  export function resolveSpaceStations(
    props: Parameters<typeof resolveSpaceStationsModule.resolveSpaceStations>[0],
  ): ReturnType<typeof resolveSpaceStationsModule.resolveSpaceStations> {
    return resolveSpaceStationsModule.resolveSpaceStations(props);
  }

  /**
   * Reconcile declared terrain border seams across adjacent parcels using border-only
   * samples and public-named path/stream/water continuations (#8816).
   */
  export function reconcileTerrainBorders(
    props: Parameters<typeof reconcileTerrainBordersModule.reconcileTerrainBorders>[0],
  ): ReturnType<typeof reconcileTerrainBordersModule.reconcileTerrainBorders> {
    return reconcileTerrainBordersModule.reconcileTerrainBorders(props);
  }

  /**
   * Evaluate releasable wall pieces against openings and answer timed pre-release vs
   * post-release state for one wall without compiling sibling walls (#8818).
   */
  export function evaluateWallRelease(
    props: Parameters<typeof evaluateWallReleaseModule.evaluateWallRelease>[0],
  ): ReturnType<typeof evaluateWallReleaseModule.evaluateWallRelease> {
    return evaluateWallReleaseModule.evaluateWallRelease(props);
  }

  /**
   * Prepare the conservative shot-scoped occurrence bounds index over compiled placements
   * backed directly by `collisionIndex` (#8819).
   */
  export function prepareOccurrenceIndex(
    placements: Parameters<typeof prepareOccurrenceIndexModule.prepareOccurrenceIndex>[0],
  ): ReturnType<typeof prepareOccurrenceIndexModule.prepareOccurrenceIndex> {
    return prepareOccurrenceIndexModule.prepareOccurrenceIndex(placements);
  }

  /**
   * Prepare shared water surface, wet-line, wade-depth, flow, and underwater camera medium
   * queries once per water body for ground, routes, physics buoyancy, and film views (#8829).
   * The caller supplies the law by which stated waves run, and it is asked at the first read of such water.
   */
  export function prepareWaterQuery(
    props: Parameters<typeof prepareWaterQueryModule.prepareWaterQuery>[0],
  ): ReturnType<typeof prepareWaterQueryModule.prepareWaterQuery> {
    return prepareWaterQueryModule.prepareWaterQuery(props);
  }

  /**
   * Prepare region-bounded air medium and falling precipitation queries ending at walls
   * and keeping rain out under cover (#8831).
   */
  export function prepareEnvironmentAir(
    props: Parameters<typeof prepareEnvironmentAirModule.prepareEnvironmentAir>[0],
  ): ReturnType<typeof prepareEnvironmentAirModule.prepareEnvironmentAir> {
    return prepareEnvironmentAirModule.prepareEnvironmentAir(props);
  }

  /**
   * Hollow host ground or solid matter by named `#8812` regions, publishing stacked floor
   * layers, walls/ceilings with separate roughness, mouth loops, and thickness checks (#8838).
   */
  export function prepareHollowedMatter(
    props: Parameters<typeof prepareHollowedMatterModule.prepareHollowedMatter>[0],
  ): ReturnType<typeof prepareHollowedMatterModule.prepareHollowedMatter> {
    return prepareHollowedMatterModule.prepareHollowedMatter(props);
  }

  /**
   * Validate and lower declarative `IWindow` profiles in an environment coupling
   * into explicit numeric `rows`, preserving explicit numeric tables unchanged.
   */
  export function resolveCoupling(
    coupling: Parameters<typeof resolveEnvironmentCoupling>[0],
  ): ReturnType<typeof resolveEnvironmentCoupling> {
    return resolveEnvironmentCoupling(coupling);
  }
}
