import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieEnvironmentMechanism,
  IAutoMovieEnvironmentReader,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentRoomViews,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentSupport,
  IAutoMovieEnvironmentTrack,
  IAutoMovieEnvironmentWalkable,
  IAutoMovieErrorBase,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieGeometryError,
  IAutoMovieJointClearance,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePassageObstacle,
  IAutoMoviePropSpec,
  IAutoMovieResult,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieRouteError,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieSetPieceSupport,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWallMount,
  IAutoMovieWorldBounds,
} from "..";

/** Request independent spatial products from one stage. */
export interface IAutoMovieCompilerEnvironment {
  /**
   * First impassable footprint along a floor segment. Null means that nothing which could be read is in
   * the way. A solid or an opening that cannot be read is named in the errors, and the others are measured.
   */
  firstBlock(
    request: IAutoMovieCompilerEnvironment.IPassage,
  ): IAutoMovieResult<
    IAutoMoviePassageObstacle.IBlock | null,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    IAutoMoviePassageObstacle.IBlock | null
  >;

  /**
   * First solid that a body touches on any way, while it and the others move and turn. Null means that it
   * touches nothing that could be read. A solid or a stop that cannot be read is named in the errors, and
   * the others are measured.
   *
   * It answers for shapes and ways that are given. {@link route} finds a way, and {@link firstBlock}
   * measures a breadth and a height on one straight line through openings.
   */
  firstTouch(
    request: IAutoMovieCompilerEnvironment.ITravel,
  ): IAutoMovieResult<
    IAutoMovieCompilerEnvironment.ITouch | null,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    IAutoMovieCompilerEnvironment.ITouch | null
  >;

  /**
   * Lay out every entry without requiring a performance or edit.
   *
   * A failure still carries the environment. Things that overlap or do not fit
   * stand as they are declared, only what has no size or place is left out, and
   * each difference is an error at its place. The value is null only where there
   * is no environment to lay out. Every other question here, asked by a name,
   * repeats those errors beside its answer; asked by the compiled environment, it
   * states only what the question met.
   */
  compile(
    request: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
  ): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieCompiledEnvironment | null>;

  /**
   * Retain a snapshot at one instant without changing the source environment.
   *
   * Pass the value to readers such as {@link sights} or {@link routeGraph}.
   * Keep usable parts of the layout beside findings for unresolved placements.
   * A missing environment or unusable snapshot gives null.
   */
  pose(
    request: IAutoMovieCompilerEnvironment.IPose,
  ): IAutoMovieResult<
    IAutoMovieCompiledEnvironment,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    IAutoMovieCompiledEnvironment | null
  >;

  /**
   * Prepare poses of the selected placement paths and their mechanical followers.
   *
   * A reader always starts at the supplied publication's original layout, even after
   * edits or session close. It takes the same finite scene seconds, states and released
   * pieces as `pose`. An unselected path gives a finding beside any usable placements.
   * Preparation findings travel with each affected read. Custom environments without
   * prepared poses provide only the live `pose` operation.
   */
  preparePose?(
    environment: IAutoMovieCompiledEnvironment,
    paths: readonly IAutoMovieEnvironmentAnchor["path"][],
  ): (input: Omit<IAutoMovieCompilerEnvironment.IPose, "environment">) =>
    ReturnType<IAutoMovieCompilerEnvironment["pose"]>;

  /** Bind resolved child spaces and their carrier ports to this layout revision. */
  prepareRiding?(
    environment: IAutoMovieCompiledEnvironment,
  ): IAutoMovieResult<
    IAutoMovieCompilerEnvironment.IRidingReader,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    null
  >;

  /**
   * Read active sight demands in declaration and occurrence order.
   *
   * No active demands gives an empty list. A lookup by name repeats layout
   * and sight findings beside the answers. A retained snapshot reports only
   * findings from this read. A missing or unusable environment gives null.
   */
  sights(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<
    readonly IAutoMovieCompilerEnvironment.ISight[],
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    readonly IAutoMovieCompilerEnvironment.ISight[] | null
  >;

  /** Named rest frame resolved in world coordinates. */
  anchor(
    request: IAutoMovieCompilerEnvironment.INamed,
  ): IAutoMovieResult<IAutoMovieEnvironmentAnchor, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentAnchor | null>;

  /**
   * The ground under one point.
   *
   * A valid uncovered point returns null, also one with every surface above its
   * `below`. Where several surfaces at one height
   * differ in material or sound, the first declared one answers beside a finding.
   */
  ground(
    request: IAutoMovieCompilerEnvironment.IGround,
  ): IAutoMovieResult<IAutoMovieEnvironmentGround | null, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentGround | null>;

  /** Supporting faces in declaration order. */
  supports(
    request: IAutoMovieCompilerEnvironment.ISupports,
  ): IAutoMovieResult<readonly IAutoMovieEnvironmentSupport[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieEnvironmentSupport[] | null>;

  /**
   * One eroded layer and its clear portals for a round agent. {@link route} plans
   * for a body that is longer than wide.
   *
   * A floor on which the way of the agent cannot be found is left out with a
   * finding, and the other floors of the layer are given.
   */
  walkable(
    request: IAutoMovieCompilerEnvironment.IWalkable,
  ): IAutoMovieResult<IAutoMovieEnvironmentWalkable, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentWalkable | null>;

  /** Directed topology, independent of agent size. */
  routeGraph(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<IAutoMovieEnvironmentRouteGraph, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentRouteGraph | null>;

  /**
   * Route a body through the compiled environment's route graph by physical support and
   * travel manners without opening non-floor links for walking-only bodies.
   */
  linkRoute(
    request: IAutoMovieCompilerEnvironment.ILinkRouteRequest,
  ): IAutoMovieResult<
    IAutoMovieCompilerEnvironment.ILinkRoute,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale"> | IAutoMovieCompilerEnvironment.ILinkRouteError,
    IAutoMovieCompilerEnvironment.ILinkRoute | null
  >;

  /**
   * Plan a way for one body through everything that stands in the environment at
   * the second it leaves.
   *
   * Mechanisms stand as declared unless a state says otherwise or a coupling of the
   * place moves them with one that does, so a door that nothing opens is a wall. The body bears only on ground that is walkable and
   * available by then. A refusal of the plan names the placement that fails and
   * holds the way to the reachable place nearest to the goal, for a preview. A start
   * or a goal where the body cannot stand is named with its distance to the nearest
   * place where it can, and the way begins or ends there. The way is null where no
   * place was found to start from, or the request fails.
   */
  route(
    request: IAutoMovieCompilerEnvironment.IRoute,
  ): IAutoMovieResult<
    IAutoMovieRoutePlan.IRoute,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale"> | IAutoMovieGeometryError | IAutoMovieRouteError,
    IAutoMovieRoutePlan.IRoute | null
  >;

  /** One shared rest collision index. */
  collisionWorld(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<IAutoMovieEnvironmentCollisionWorld, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentCollisionWorld | null>;

  /**
   * Stable candidate order including touching bounds.
   *
   * Compare complete shapes and frames when backdating. Physics performs the actual test.
   */
  collisionWithin(
    request: IAutoMovieCompilerEnvironment.IWithin,
  ): IAutoMovieResult<readonly IAutoMovieEnvironmentCollisionShape[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieEnvironmentCollisionShape[] | null>;

  /** Named rest mechanism. */
  fixture(
    request: IAutoMovieCompilerEnvironment.INamed,
  ): IAutoMovieResult<IAutoMovieEnvironmentMechanism, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentMechanism | null>;

  /** Track and stop distances. */
  track(
    request: IAutoMovieCompilerEnvironment.INamed,
  ): IAutoMovieResult<IAutoMovieEnvironmentTrack, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentTrack | null>;

  /**
   * All emitters and image lighting before filtering. Null when neither exists.
   *
   * Where the sets state different images, the first one lights beside a finding.
   */
  lights(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<
    Omit<IAutoMovieEnvironmentLightSet, "id"> | null,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    Omit<IAutoMovieEnvironmentLightSet, "id"> | null
  >;

  /** Named sets in declaration order. */
  lightSets(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieEnvironmentLightSet[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieEnvironmentLightSet[] | null>;

  /** Enumerate every resolved world frame in expansion order. */
  anchors(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieEnvironmentAnchor[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieEnvironmentAnchor[] | null>;

  /** What the spaces of the place are, over the things that stand in it. None where nothing names a space. */
  spaceLayers(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieSpaceLayer[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieSpaceLayer[] | null>;

  /** Resolve repeated placements and their appearance in declared set order. */
  instances(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieCompilerEnvironment.IInstances[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieCompilerEnvironment.IInstances[] | null>;

  /** Include generated terrain and construction in addition to placed models. */
  display(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieCompilerEnvironment.IDraw[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieCompilerEnvironment.IDraw[] | null>;

  /**
   * The faces that close one room of a building, each with its material and its
   * openings. A space that no building encloses, such as a terrain, has none.
   */
  roomFaces(
    request: IAutoMovieCompilerEnvironment.ISpace,
  ): IAutoMovieResult<readonly IAutoMovieEnvironmentRoomFace[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieEnvironmentRoomFace[] | null>;

  /**
   * Choose the views that together read the faces of one room, past what stands in
   * it at rest. A space that no building encloses has none.
   */
  roomViews(
    request: IAutoMovieCompilerEnvironment.IRoomViews,
  ): IAutoMovieResult<IAutoMovieEnvironmentRoomViews, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentRoomViews | null>;

  /** Checked prop occurrences in placement order. */
  props(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMoviePropSpec[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMoviePropSpec[] | null>;

  /** Wall attachments. */
  mounts(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieWallMount[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieWallMount[] | null>;

  /** One bearing assessment per placement, including an intentional suspension. */
  supportReport(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieSetPieceSupport[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieSetPieceSupport[] | null>;

  /** What each leaf meets over the whole range of its joint, ordered by joint and then by placement. */
  clearances(
    environment: IAutoMovieCompilerEnvironment.IKey,
  ): IAutoMovieResult<readonly IAutoMovieJointClearance[], IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly IAutoMovieJointClearance[] | null>;

  /** Bind only the requested layers and anchors to the current snapshot. */
  prepare(
    request: IAutoMovieCompilerEnvironment.IPrepare,
  ): IAutoMovieResult<IAutoMovieEnvironmentReader, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IAutoMovieEnvironmentReader | null>;
}

/** Structural keys retain occurrence identity independently of content. */
export declare namespace IAutoMovieCompilerEnvironment {
  /** Evaluate static world footprints and apertures in metres, independently of a scene. */
  export interface IPassage {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly need: IAutoMoviePassageObstacle.INeed;
    readonly obstacles: readonly IAutoMovieCompilerEnvironment.IObstacle[];
  }

  /**
   * A moving obstacle requires a resolved placement at the requested instant. Its footprint may be any
   * outline here: hollow, a wall without thickness between two corners, or one post.
   */
  export interface IObstacle extends Omit<IAutoMoviePassageObstacle, "motion"> {
    readonly motion?: never;
  }

  /**
   * A body on its way and what it may touch. It is followed from its own first stop to the last stop of
   * any of them.
   */
  export interface ITravel {
    /** The body that is followed. */
    readonly body: IAutoMovieCompilerEnvironment.ITraveller;

    /**
     * What it may touch. A ground on which it rests or rolls is touched from the beginning, so
     * leave that one out.
     */
    readonly others: readonly IAutoMovieCompilerEnvironment.ITraveller[];

    /**
     * Metres between two solids below which they count as touching, 0.001 when absent. The second found
     * is at most as early as this distance takes at the speed of the two.
     *
     * @exclusiveMinimum 0
     */
    readonly margin?: number;
  }

  /** Solids that move together. */
  export interface ITraveller {
    /** Its id, which a touch names. */
    readonly id: string;

    /** Its solids in its own axes. */
    readonly solids: readonly IAutoMovieRigSolid[];

    /**
     * Where its axes are, each stop later than the one before it. One stop stands still. Between two its
     * origin runs straight and it turns the shorter way, both evenly, so a bent way takes as many stops
     * as it needs. Before the first and after the last it rests.
     */
    readonly stops: readonly IAutoMovieCompilerEnvironment.ITravelStop[];
  }

  /** A place on a way. */
  export interface ITravelStop {
    /** Seconds, on one clock for all. */
    readonly time: number;

    /** Its own axes to world, metres. */
    readonly place: IAutoMovieRigidTransform;
  }

  /** The first touch on a way. */
  export interface ITouch {
    /** What is touched. */
    readonly id: string;

    /** The solid of the body. */
    readonly own: string;

    /** The solid that it touches. */
    readonly solid: string;

    /** Second of the touch. */
    readonly time: number;

    /** Metres between both then. Below 0 where they overlap already at the first stop. */
    readonly gap: number;

    /** The place on what is touched, world metres. */
    readonly at: IAutoMovieVector3;

    /** Unit direction from the body to it. */
    readonly normal: IAutoMovieVector3;
  }

  /** A detached set of explicit transforms, with no further draws required. */
  export interface IInstances {
    readonly path: readonly [entry: string, ...owners: string[]];
    /** Set frame to world in metres. */
    readonly frame: IAutoMovieRigidTransform;
    /** Set-local model bindings in declaration order, shared by all occurrences. */
    readonly prototypes: readonly IPrototype[];
    /** Each translation and rotation is relative to the set frame. */
    readonly transforms: readonly IInstance[];
  }

  /** A resolved occurrence with no remaining random prototype choice. */
  export interface IInstance extends IAutoMovieExplicitInstanceTransform {
    /** Id in this set's prototype table. */
    readonly prototype: string;
  }

  /** The retained model publication used to place each instance of this prototype. */
  export interface IPrototype {
    readonly id: string;
    readonly model: IAutoMovieModelPublication;
  }

  /** Rest model with meshes, materials and images in this placement's frame. */
  export interface IDraw {
    readonly placement: string;
    readonly model: IAutoMovieModel;
  }

  /** A retained compilation is never looked up again by its authored id. */
  export type IKey = string | IAutoMovieCompiledEnvironment | IAutoMovieCompilerSelection<"environment">;

  /** One resolved link in parent-before-child order, before the environment frame. */
  export interface IRidingBinding {
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly parentPath: IAutoMovieEnvironmentAnchor["path"] | null;
    readonly part: IAutoMovieEnvironmentAnchor["path"];
    readonly port: string | null;
    readonly restOffset: IAutoMovieRigidTransform;
    readonly carrier: IAutoMovieRigidTransform;
    readonly portFrame: IAutoMovieRigidTransform | null;
  }

  /** Read a moved layout on the same retained revision, including any joint pose and pickups. */
  export interface IRidingReader {
    readonly bindings: readonly IRidingBinding[];

    /**
     * Apply each occurrence's world-space change once. An absent change leaves
     * the occurrence fixed. The callback is used only during this read.
     */
    read(
      environment: IAutoMovieCompiledEnvironment,
      delta: (path: readonly string[]) => IAutoMovieRigidTransform | undefined,
    ): ReturnType<IAutoMovieCompilerEnvironment["pose"]>;
  }

  /** Select the placement states that hold at one scene instant. */
  export interface IPose {
    /**
     * A retained snapshot selects its original layout revision across edits.
     * Each pose starts from that layout, even when the snapshot already carries a pose.
     */
    readonly environment: IKey;

    /** Finite scene seconds, inclusive of changes at this instant. Defaults to zero. */
    readonly at?: number;

    /** Placement changes under the timing rules of {@link IState}. Omit or pass [] for the rest layout. */
    readonly states?: readonly IState[];

    /**
     * Qualified ids of wall, floor, ceiling or roof pieces already taken by staged bodies at this instant.
     * The snapshot omits their rest solids and draws and opens their faces. Omit to restore all pieces.
     * An unknown or non-releasable id gives a finding beside the valid releases.
     */
    readonly released?: readonly string[];
  }

  /** Visibility of one target from its declared observer in the selected environment. */
  export interface ISight {
    /** Local demand identifier, unique among siblings. */
    readonly id: string;

    /** Literal occurrence segments followed by the demand id. A slash within a key stays literal. */
    readonly path: readonly [string, ...string[]];

    /** Whether the bounds establish the demand, rule it out or leave both possibilities open. */
    readonly verdict: "met" | "broken" | "undecided";

    /**
     * Estimated visible fraction. With no rays, use the bounds to distinguish
     * proven occlusion from an unmeasured target.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;

    /** Inclusive limits on visibility through openings and past the checked obstacles. */
    readonly bounds: ISightBounds;

    /** True when the bounds determine the exact share. A wider interval can still decide the verdict. */
    readonly proven: boolean;

    /** Reported blocker identifier, or null when no blocker was identified. */
    readonly primaryBlocker: string | null;

    /**
     * Number of visibility rays cast for this demand.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly raysCast: number;

    /** True when evaluation was skipped. Absent or false for an evaluated demand. */
    readonly skipped?: boolean;
  }

  /** Bounds on the visible fraction, with min no greater than max. */
  export interface ISightBounds {
    /**
     * Fraction known to be visible.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly min: number;

    /**
     * Fraction that may be visible.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly max: number;
  }

  /** A requested anchor, mechanism or ride in the environment. */
  export interface INamed {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    /** Scoped occurrence path. */
    readonly path: IAutoMovieEnvironmentAnchor["path"];
  }

  /** World point in an identified layer. */
  export interface IGround extends IAutoMovieEnvironmentGround.IPoint {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
  }

  /** Only the requested kind and layer participate in this projection. */
  export interface ISupports {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    /** Compiled space id. */
    readonly spaceId: string;

    /** Omission requests every support kind. */
    readonly kind?: IAutoMovieEnvironmentSupport["kind"];
  }

  /** Walkable-region query taking caller-supplied agent dimensions separately from the mesh. */
  export interface IWalkable {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    /** Layer to erode. */
    readonly spaceId: string;

    /** Motion-supplied dimensions in metres. */
    readonly agent: IAutoMovieEnvironmentWalkable.IAgent;
  }

  /** A plan whose scene is the environment itself. */
  export interface IRoute extends Omit<IAutoMovieRoutePlan.IProps, "scene"> {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;

    /** Mechanisms that have moved by some second; none when absent. */
    readonly states?: readonly IState[];
  }

  /** How the joints of one placement stand from a second on. */
  export interface IState {
    /**
     * The placement's path, such as building, storey and opening of a door. The one of a
     * carrier or of its stop moves its cars, as {@link IAutoMovieEnvironmentCoupling} names them.
     */
    readonly path: IAutoMovieEnvironmentAnchor["path"];

    /**
     * Values of its joints, as its model's `pose` query takes them. What the couplings of the
     * place tie to them follows.
     */
    readonly state: IAutoMovieModelReader.IState;

    /**
     * Second on the scene's clock from which it holds; from the beginning when
     * absent. Of several states of a placement, the one with the latest second
     * that has come holds, and of equal ones the last.
     */
    readonly from?: number;
  }

  /** Bound query whose inclusive overlap check includes touching faces. */
  export interface IWithin {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    /** Finite ordered world bounds of the whole query volume, in metres. */
    readonly bound: IAutoMovieWorldBounds;
  }

  /** Prepared demand for one environment. */
  export interface IPrepare extends IAutoMovieEnvironmentReader.IRequest {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
  }

  /** A single space in a retained or currently registered environment. */
  export interface ISpace {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    readonly spaceId: string;
  }

  /** A room and what counts as reading its faces. */
  export interface IRoomViews
    extends ISpace, IAutoMovieEnvironmentRoomViews.ILimits {}

  /** Request to route a body over a compiled environment's route graph by physical manners. */
  export interface ILinkRouteRequest {
    readonly environment: IAutoMovieCompilerEnvironment.IKey;
    readonly from: string;
    readonly to: string;
    readonly body: IAutoMovieRoutePlan.IBody;
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => number | null;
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
}
