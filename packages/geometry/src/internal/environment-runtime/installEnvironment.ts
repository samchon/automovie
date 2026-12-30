import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentReader,
  IAutoMovieEnvironmentWalkable,
  IAutoMovieGeometryError,
  IAutoMovieJointClearance,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePassageObstacle,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
  IAutoMovieSetPieceSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { unanswered } from "../family/unanswered";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { pathValues } from "../path-tree/pathValues";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import { askRoute } from "../route-plan/askRoute";
import { firstTouch } from "../solid-travel/firstTouch";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentAttempt } from "./environmentAttempt";
import { environmentElementResults } from "./environmentElementResults";
import { environmentFaults } from "./environmentFaults";
import { environmentFinding } from "./environmentFinding";
import { environmentGround } from "./environmentGround";
import { environmentInput } from "./environmentInput";
import { environmentKey } from "./environmentKey";
import { checkEnvironmentFinishes } from "./checkEnvironmentFinishes";
import { environmentLooks } from "./environmentLooks";
import { environmentReader } from "./environmentReader";
import { environmentReport } from "./environmentReport";
import { environmentScene } from "./environmentScene";
import { environmentShape } from "./environmentShape";
import { environmentStates } from "./environmentStates";
import { evaluateDeclaredSights } from "./evaluateDeclaredSights";
import { firstBlock } from "./firstBlock";
import { groundShape } from "./groundShape";
import { jointClearances } from "./jointClearances";
import { layGround } from "./layGround";
import { mechanismMoves } from "./mechanismMoves";
import { planLinkRoute } from "./planLinkRoute";
import { prepareLinkRouteGraph } from "./prepareLinkRouteGraph";
import { prepareWaterQuery } from "./prepareWaterQuery";
import { readEnvironmentSource } from "./readEnvironmentSource";
import type { readEnvironmentSpace } from "./readEnvironmentSpace";
import { prepareRoomFaces } from "./prepareRoomFaces";
import { releaseWallPlacements } from "./releaseWallPlacements";
import { roomViews } from "./roomViews";
import { sameImage } from "./sameImage";
import { terrainDrawing } from "./terrainDrawing";
import { walkableRegions } from "./walkableRegions";

type WaterRead = (
  request: IAutoMovieCompilerRequest, key: IAutoMovieCompilerEnvironment.IKey,
) => IAutoMovieResult<readonly ICompiledWaterBody[],
  IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, readonly ICompiledWaterBody[] | null>;

export function installEnvironment(
  registry: IAutoMovieCompilerRegistry,
  resolveSpace?: readEnvironmentSpace.Resolve,
  resolvePartUse?: environmentInput.ResolvePartUse,
  kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerEnvironment {
  type Key = IAutoMovieCompilerEnvironment.IKey;
  type Told = IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">;
  type Result<T> = IAutoMovieResult<T, Told, T | null>;
  /** A layout as the session keeps it, which every question about an equal place reads. */
  interface IPlace {
    readonly readRoomFaces: ReturnType<typeof prepareRoomFaces>;
    readonly state: IEnvironmentState;
    /** Resolve states against this layout, including paths of states that start after the requested second. */
    readonly moves: (
      states: readonly IAutoMovieCompilerEnvironment.IState[],
      at: number,
      tell: (fault: EnvironmentFault) => void,
    ) => ReturnType<ReturnType<typeof mechanismMoves>>;
    /** Its solids near a box, indexed at the first question for them. */
    readonly solids: ReturnType<typeof collisionIndex.retained<IAutoMovieEnvironmentCollisionShape>>;
    /** Compiled spaces indexed by id on first space-scoped demand. */
    readonly spaceOf: (spaceId: string) => IEnvironmentState["layout"]["spaces"][number] | undefined;
    /** Patches grouped by space id on first space-scoped demand. */
    readonly patchesOf: (spaceId: string) => readonly IEnvironmentState.IPatch[];
    /** Portals grouped by space id on first space-scoped demand. */
    readonly portalsOf: (spaceId: string) => readonly IEnvironmentState["portals"][number][];
    /** The ground of one of its layers, prepared at the first question for it. */
    readonly groundOf: (spaceId: string) => ReturnType<typeof environmentGround>;
    /** Anchors indexed by literal path segments on first anchor/site demand. */
    readonly anchorOf: (
      path: readonly string[],
    ) => IAutoMovieEnvironmentAnchor | undefined;
    /** Anchored vs movable collision partition prepared once on first demand. */
    readonly collisionWorldOf: () => {
      readonly key: string;
      readonly anchored: readonly IAutoMovieEnvironmentCollisionShape[];
      readonly movable: readonly IAutoMovieEnvironmentCollisionShape[];
    };
    /** Walkable supports grouped by space id on first demand. */
    readonly supportsOf: (
      spaceId: string,
      kind?: string,
    ) => readonly IEnvironmentState.IPatch["support"][];
    /** Static drawing records keyed by placement id on first demand. */
    readonly staticDrawings: () => ReadonlyMap<string, IAutoMovieCompilerEnvironment.IDraw>;
    /** Shared water query prepared lazily once per retained state when `state.waters` is present (#8931). */
    readonly waterQueryOf: () => ReturnType<typeof prepareWaterQuery> | undefined;
    /** Static link-route graph prepared lazily once per retained state for repeated `linkRoute` calls. */
    readonly linkRouteGraphOf: () => ReturnType<typeof prepareLinkRouteGraph>;
    /** Carriers may name a state, but only their cars have placements. */
    readonly placementOf: ReturnType<typeof environmentStates>["placementOf"];
    /** Only routes need the grounds of moved models. A pose uses the layout's own ground pass. */
    readonly movingGrounds: (id: string) => readonly IEnvironmentState.IGround[];
  }
  interface IRetained extends IPlace {
    /** Always re-sample the original occurrence, including on a reverse seek. */
    readonly original?: IRetained;
    readonly input: IEnvironmentInput;
    readonly dependencies: Result<null>;
    /**
     * The compiler's own publication, which can be asked for more, in place of the copy
     * that the kept layout holds.
     */
    readonly modelOf: (kept: IAutoMovieModelPublication) => IAutoMovieModelPublication;
  }
  /** An input of a layout behind the digest of its key, so that no record holds the models. */
  interface IAsked {
    readonly input: IEnvironmentInput;
    readonly key: string;
    readonly release?: {
      readonly ids: readonly string[];
      readonly baseKey: string;
      readonly retained?: IEnvironmentState;
    };
  }
  /** Private slot bound only to snapshots exposed by this install; uncopyable by descriptors. */
  class RetainedSnapshot implements IAutoMovieCompiledEnvironment {
    readonly #entry: IRetained;
    public readonly id: IAutoMovieCompiledEnvironment["id"];
    public readonly scope: IAutoMovieCompiledEnvironment["scope"];
    public readonly spaces: IAutoMovieCompiledEnvironment["spaces"];
    public readonly key: IAutoMovieCompiledEnvironment["key"];
    public readonly placements: IAutoMovieCompiledEnvironment["placements"];
    public constructor(source: IAutoMovieCompiledEnvironment, value: IRetained) {
      this.#entry = value;
      this.id = source.id;
      this.scope = source.scope;
      this.spaces = source.spaces;
      this.key = source.key;
      this.placements = source.placements;
      Object.setPrototypeOf(this, Object.prototype);
    }
    public static read(source: object): IRetained | undefined {
      return #entry in source ? (source as RetainedSnapshot).#entry : undefined;
    }
  }
  const source = registry.register<
    IAutoMovieCompilerSelection<"environment">,
    readEnvironmentSource.IPlan,
    readEnvironmentSource.Kind,
    readEnvironmentSource.IPlan | null
  >({
    name: "environment.source",
    frozen: true,
    execute: (context, req) => readEnvironmentSource(context, req, kinds),
  });
  const sameList = <T>(a: readonly T[], b: readonly T[]): boolean => {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i: number = 0; i < a.length; ++i)
      if (a[i] !== b[i]) return false;
    return true;
  };
  const sameSnapshot = (
    before: environmentElementResults.ISnapshot,
    after: environmentElementResults.ISnapshot,
  ): boolean => {
    if (before === after || before.state === after.state) return true;
    if (before.fullKey !== after.fullKey || before.fullKey !== null) return false;
    if (before.state.layout.key !== after.state.layout.key) return false;
    if (before.elements.size !== after.elements.size || before.children.size !== after.children.size)
      return false;
    for (const [id, prev] of before.elements) {
      const next = after.elements.get(id);
      if (
        !next ||
        prev.structuralKey !== next.structuralKey ||
        prev.appearanceKey !== next.appearanceKey ||
        prev.frameKey !== next.frameKey ||
        prev.failed !== next.failed
      )
        return false;
    }
    for (const [pathKey, prev] of before.children) {
      const next = after.children.get(pathKey);
      // A child without a key can differ although both have none.
      if (!next || prev.contentKey === null || prev.contentKey !== next.contentKey ||
        prev.frameKey !== next.frameKey) return false;
    }
    return (
      sameList(before.state.drawings, after.state.drawings) &&
      sameList(before.state.terrain, after.state.terrain) &&
      sameList(before.state.patches, after.state.patches) &&
      sameList(before.state.grounds, after.state.grounds) &&
      sameList(before.state.rooms, after.state.rooms) &&
      sameList(before.state.sweeps.leaves, after.state.sweeps.leaves) &&
      sameList(before.state.sweeps.obstacles, after.state.sweeps.obstacles) &&
      sameList(before.state.instanceModels ?? [], after.state.instanceModels ?? [])
    );
  };
  const elements = registry.register<
    IAsked,
    environmentElementResults.ISnapshot,
    AutoMovieEnvironmentFindingKind,
    environmentElementResults.ISnapshot | null
  >({
    name: "environment.elements",
    key: ({ key }) => key,
    identity: ({ input }) => JSON.stringify([input.source.id, input.scope]),
    opaque: true,
    borrowable: true,
    equals: sameSnapshot,
    execute(context, { input: { input } }, before) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.layout", fault)); };
      try {
        const snapshot = environmentElementResults.evaluate(
          input,
          (content: unknown): string => context.digest(content),
          before ?? undefined,
        );
        for (const fault of snapshot.faults) tell(fault);
        return errors.length ? { success: false, value: snapshot, errors } : { success: true, value: snapshot };
      } catch (error) {
        environmentFaults(error, []).forEach(tell);
        return { success: false, value: null, errors };
      }
    },
  });
  const layout = registry.register<IAsked, IEnvironmentState, AutoMovieEnvironmentFindingKind,
    IEnvironmentState | null>({
    name: "environment.layout",
    key: ({ key }) => key,
    // Its readers see the kept one itself, so none of them may write into it.
    frozen: true,
    execute(context, asked) {
      const { input, release } = asked.input;
      if (release?.retained) {
        const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
        const state = releaseWallPlacements(release.retained, release.ids, (data) => context.digest(data),
          (fault) => errors.push(environmentFinding("environment.pose", fault)));
        const sights = evaluateDeclaredSights(input, state, errors);
        const value = sights.length ? { ...state, sights } : state;
        return errors.length ? { success: false, value, errors } : { success: true, value };
      }
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] =
        checkEnvironmentFinishes(input.source, input.kinds);
      for (const { path, input: child } of input.layouts ?? [])
        for (const error of checkEnvironmentFinishes(child.source, child.kinds))
          errors.push({ ...error, segments: ["space", ...path, "layout", ...error.segments] });
      const warnings = environmentLooks(input.source, input.kinds);
      for (const { path, input: child } of input.layouts ?? [])
        for (const warning of environmentLooks(child.source, child.kinds))
          warnings.push({ ...warning, segments: ["space", ...path, "layout", ...warning.segments] });
      const heard = warnings.length ? { warnings } : {};
      const built = elements(context, release ? { input: { input, key: release.baseKey } } : asked);
      if (!built.success) errors.push(...built.errors);
      if (built.value === null)
        return { success: false, value: null, errors, ...heard };
      const state = release ? releaseWallPlacements(built.value.state, release.ids, (data) => context.digest(data),
        (fault) => errors.push(environmentFinding("environment.pose", fault))) : built.value.state;
      const sights = evaluateDeclaredSights(input, state, errors);
      const value: IEnvironmentState = sights.length > 0 ? { ...state, sights } : state;
      return errors.length ? { success: false, value, errors, ...heard } : { success: true, value, ...heard };
    },
  });
  const place = registry.register<IAsked, IPlace, AutoMovieEnvironmentFindingKind, IPlace | null>(
    {
      name: "environment.place",
      key: ({ key }) => key,
      opaque: true,
      equals: (before, after) => before.state === after.state,
      execute(context, key) {
        const laid = layout(context, key);
        if (laid.value === null) return unanswered(laid);
        const state: IEnvironmentState = laid.value;
        let preparedMoves: ReturnType<typeof mechanismMoves> | undefined;
        let targets: ReturnType<typeof environmentStates> | undefined;
        // The retained layout owns the index. Reverse seeks on posed snapshots use the original layout.
        function stateTargets(): ReturnType<typeof environmentStates> {
          targets ??= environmentStates(state.layout.placements, state.mechanism.ways);
          return targets;
        }
        let anchorTree: IPathTree<string, IAutoMovieEnvironmentAnchor> | undefined;
        let partitionedCollisions:
          | {
              readonly key: string;
              readonly anchored: readonly IAutoMovieEnvironmentCollisionShape[];
              readonly movable: readonly IAutoMovieEnvironmentCollisionShape[];
            }
          | undefined;
        let spacesById:
          | Map<string, IEnvironmentState["layout"]["spaces"][number]>
          | undefined;
        let patchesBySpace:
          | Map<string, readonly IEnvironmentState.IPatch[]>
          | undefined;
        let portalsBySpace:
          | Map<string, readonly IEnvironmentState["portals"][number][]>
          | undefined;
        let supportsBySpace:
          | Map<string, readonly IEnvironmentState.IPatch["support"][]>
          | undefined;
        let drawingsByPlacement:
          | Map<string, IAutoMovieCompilerEnvironment.IDraw>
          | undefined;
        let preparedWater: ReturnType<typeof prepareWaterQuery> | null | undefined;
        let preparedLinkRouteGraph: ReturnType<typeof prepareLinkRouteGraph> | undefined;
        let roomFacesReader: ReturnType<typeof prepareRoomFaces> | undefined;
        let groundsByEntry: Map<string, IEnvironmentState.IGround[]> | undefined;
        const grounds: Map<string, ReturnType<IPlace["groundOf"]>> = new Map();
        // The first layer query builds this index for both direct queries and prepared readers.
        // Ground queries here use world-space patches. Only a local-height request needs layer frames.
        function spaceOf(spaceId: string): IEnvironmentState["layout"]["spaces"][number] | undefined {
          if (!spacesById) {
            spacesById = new Map();
            for (const space of state.layout.spaces) spacesById.set(space.id, space);
          }
          return spacesById.get(spaceId);
        }
        const getPatchesBySpace = (): Map<string, readonly IEnvironmentState.IPatch[]> => {
          if (!patchesBySpace) {
            const grouped: Map<string, IEnvironmentState.IPatch[]> = new Map();
            for (const patch of state.patches) {
              const sid: string = patch.support.spaceId;
              let bucket: IEnvironmentState.IPatch[] | undefined = grouped.get(sid);
              if (!bucket) grouped.set(sid, (bucket = []));
              bucket.push(patch);
            }
            patchesBySpace = grouped;
          }
          return patchesBySpace;
        };
        const getPortalsBySpace = (): Map<string, readonly IEnvironmentState["portals"][number][]> => {
          if (!portalsBySpace) {
            const grouped = new Map<string, IEnvironmentState["portals"][number][]>();
            for (const portal of state.portals) {
              let bucket = grouped.get(portal.spaceId);
              if (!bucket) grouped.set(portal.spaceId, (bucket = []));
              bucket.push(portal);
            }
            portalsBySpace = grouped;
          }
          return portalsBySpace;
        };
        const value: IPlace = {
          state,
          readRoomFaces: (spaceId) => (roomFacesReader ??= prepareRoomFaces(state))(spaceId),
          moves: (states, at, tell) => {
            if (!states.length) return [];
            const asked: readonly IAutoMovieCompilerEnvironment.IState[] = stateTargets().select(
              states,
              at,
              (i, reason) => tell(new EnvironmentFault(["states", i, "path"], reason)),
            );
            if (!asked.length) return [];
            preparedMoves ??= mechanismMoves(state.mechanism);
            return preparedMoves(asked, tell);
          },
          solids: collisionIndex.retained(() => state.collisions),
          spaceOf,
          patchesOf: (spaceId) => getPatchesBySpace().get(spaceId) ?? [],
          portalsOf: (spaceId) => getPortalsBySpace().get(spaceId) ?? [],
          groundOf: (spaceId) => {
            let known: ReturnType<typeof environmentGround> | undefined = grounds.get(spaceId);
            if (!known)
              grounds.set(
                spaceId,
                (known = environmentGround(
                  getPatchesBySpace().get(spaceId) ?? [],
                  new Set([spaceId]),
                )),
              );
            return known;
          },
          anchorOf: (path) => {
            if (!anchorTree) {
              anchorTree = { next: new Map() };
              for (const anchor of state.anchors) {
                const node = pathNode(anchorTree, anchor.path);
                if (node.value === undefined) node.value = anchor;
              }
            }
            return pathValue(anchorTree, path);
          },
          collisionWorldOf: () => {
            if (!partitionedCollisions) {
              const anchored: IAutoMovieEnvironmentCollisionShape[] = [];
              const movable: IAutoMovieEnvironmentCollisionShape[] = [];
              for (const s of state.collisions) {
                if (s.anchored) anchored.push(s);
                else movable.push(s);
              }
              partitionedCollisions = {
                key: state.worldKey,
                anchored,
                movable,
              };
            }
            return partitionedCollisions;
          },
          supportsOf: (spaceId, kind) => {
            supportsBySpace ??= new Map();
            let list = supportsBySpace.get(spaceId);
            if (!list) {
              list = (getPatchesBySpace().get(spaceId) ?? []).map((patch) => patch.support);
              supportsBySpace.set(spaceId, list);
            }
            return kind ? list.filter((s) => s.kind === kind) : list;
          },
          staticDrawings: () => {
            if (!drawingsByPlacement) {
              drawingsByPlacement = new Map(
                state.drawings.map((row) => [row.placement, row]),
              );
            }
            return drawingsByPlacement;
          },
          waterQueryOf: () => {
            if (preparedWater === undefined) {
              const waters = state.waters;
              preparedWater = waters?.length
                ? prepareWaterQuery({ waters, regions: state.regions })
                : null;
            }
            return preparedWater ?? undefined;
          },
          linkRouteGraphOf: () => {
            preparedLinkRouteGraph ??= prepareLinkRouteGraph({
              portals: state.portals,
              get links() { return state.links; },
            });
            return preparedLinkRouteGraph;
          },
          placementOf: (path) => stateTargets().placementOf(path),
          movingGrounds: (id) => {
            if (!groundsByEntry) {
              groundsByEntry = new Map();
              for (const ground of state.grounds) {
                let row = groundsByEntry.get(ground.entryId);
                if (!row) groundsByEntry.set(ground.entryId, (row = []));
                row.push(ground);
              }
            }
            return groundsByEntry.get(id) ?? [];
          },
        };
        return { ...laid, value };
      },
    },
  );
  const navigation = registry.register<Pick<IEnvironmentState, "patches" | "portals"> &
    { spaceId: string; agent: IAutoMovieEnvironmentWalkable.IAgent; frame?: IAutoMovieRigidTransform }, IAutoMovieEnvironmentWalkable,
    AutoMovieEnvironmentFindingKind, IAutoMovieEnvironmentWalkable | null>({
    name: "environment.walkable",
    execute(_, { input }) {
      return environmentAttempt("environment.walkable", (tell) =>
        walkableRegions(input, input.spaceId, input.agent, tell, input.frame),
      );
    },
  });
  const report = registry.register<Parameters<typeof environmentReport>[0], IAutoMovieSetPieceSupport[],
    AutoMovieEnvironmentFindingKind, IAutoMovieSetPieceSupport[] | null>({
    name: "environment.supportReport",
    execute(_, { input }) {
      return environmentAttempt("environment.supportReport", (tell) =>
        environmentReport(input, tell),
      );
    },
  });
  const sweeps = registry.register<IEnvironmentState.ISweeps, IAutoMovieJointClearance[],
    AutoMovieEnvironmentFindingKind, IAutoMovieJointClearance[] | null>({
    name: "environment.clearances",
    execute(_, { input }) {
      return environmentAttempt("environment.clearances", () =>
        jointClearances(input),
      );
    },
  });
  const terrain = registry.register<IEnvironmentState.ITerrain, IAutoMovieCompilerEnvironment.IDraw,
    AutoMovieEnvironmentFindingKind, IAutoMovieCompilerEnvironment.IDraw | null>(
    {
      name: "environment.terrain",
      execute(_, { input }) {
        return environmentAttempt("environment.terrain", (tell) =>
          terrainDrawing(input, tell),
        );
      },
    },
  );
  const passage = registry.register<IAutoMovieCompilerEnvironment.IPassage, IAutoMoviePassageObstacle.IBlock | null,
    AutoMovieEnvironmentFindingKind, IAutoMoviePassageObstacle.IBlock | null>({
    name: "environment.passage",
    execute(context, { input }) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.passage", fault)); };
      const value = context.service("environment.passage", (
        asked: IAutoMovieCompilerEnvironment.IPassage,
      ) =>
        firstBlock(asked, tell), input);
      return errors.length ? { success: false, value, errors } : { success: true, value };
    },
  });
  const touch = registry.register<IAutoMovieCompilerEnvironment.ITravel, IAutoMovieCompilerEnvironment.ITouch | null,
    AutoMovieEnvironmentFindingKind, IAutoMovieCompilerEnvironment.ITouch | null>({
    name: "environment.touch",
    execute(context, { input }) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.touch", fault)); };
      const value = context.service("environment.touch", (
        asked: IAutoMovieCompilerEnvironment.ITravel,
      ) =>
        firstTouch(asked, tell), input);
      return errors.length ? { success: false, value, errors } : { success: true, value };
    },
  });
  // A refused plan is a value here, since its error names a placement and no authored line.
  const way = registry.register<IAutoMovieRoutePlan.IProps, ReturnType<typeof askRoute>,
    AutoMovieEnvironmentFindingKind, ReturnType<typeof askRoute> | null>({
    name: "environment.route",
    execute(context, { input }) {
      return environmentAttempt("environment.route", () =>
        context.service("environment.route", askRoute, input),
      );
    },
  });
  // The owning session can register a private projection of environment.place.
  // Both live selections and snapshots pass through the ordinary retained reader.
  if ("registerWaters" in registry && typeof registry.registerWaters === "function") {
    const waters: WaterRead = (request, key) => open(request).waters(key);
    registry.registerWaters(waters);
  }
  return (request) => open(request).environment;

  function open(request: IAutoMovieCompilerRequest) {
    const environment: IAutoMovieCompilerEnvironment = {
      compile,
      pose,
      sights: (key) => read(key, (state) => state.sights ?? []),
      firstBlock: (input) => request.run({}, (context) => passage(context, { input })),
      firstTouch: (input) => request.run({}, (context) => touch(context, { input })),
      anchor: ({ environment, path }) => read(environment, (_, view) => {
        const found = view.anchorOf(path);
        if (!found) throw new RangeError(`Unknown anchor ${JSON.stringify(path)}`);
        return found;
      }),
      anchors: (key) => read(key, (state) => state.anchors),
      spaceLayers: (key) => read(key, (state) => state.layers),
      instances: (key) => ask(key, ({ state, modelOf }) => environmentAttempt("environment.instances", () =>
        state.instances.map(({ prototypes, ...set }) =>
          ({ ...copyPlainContent(set), prototypes: prototypes.map((
            { id, model },
          ) => ({ id, model: modelOf(model) })) })))),
      props: (key) => read(key, (state) => state.props),
      mounts: (key) => read(key, (state) => state.mounts),
      display: (key) => ask(key, (
        { state, staticDrawings },
      ): Result<readonly IAutoMovieCompilerEnvironment.IDraw[]> => {
        const baseDrawings = staticDrawings();
        let terrainDrawings: Map<string, IAutoMovieCompilerEnvironment.IDraw> | undefined;
        const errors: Told[] = [];
        for (const input of state.terrain) {
          const draw = request.run({}, (context) => terrain(context, { input }));
          if (draw.value !== null) {
            terrainDrawings ??= new Map();
            terrainDrawings.set(input.placement, draw.value);
          }
          if (!draw.success) errors.push(...draw.errors);
        }
        // A ground that cannot be drawn is told, and everything else is drawn.
        const value = copyPlainContent(state.layout.placements.flatMap(({ id }) => {
          const row = terrainDrawings?.get(id) ?? baseDrawings.get(id);
          return row ? [row] : [];
        }));
        return errors.length ? { success: false, value, errors } : { success: true, value };
      }),
      supportReport: (key) => ask(key, (
        { state: { layout, patches, drawings, terrain, mounts, props } },
      ) =>
        request.run({}, (context) => report(context, { input: { layout, patches, drawings, terrain, mounts, props } }))),
      clearances: (key) => ask(key, ({ state }) =>
        request.run({}, (context) => sweeps(context, { input: state.sweeps }))),
      lights: (key) => read(key, (state, _, tell) => {
        const images = state.sets.flatMap((set) => set.image ? [set.image] : []);
        if (images.some((image) => !sameImage(image, images[0]!)))
          tell(new EnvironmentFault([], "Several sets light the scene by different images, so the first one is taken. Select one set."));
        return state.lights.length || images.length ? { lights: state.lights, image: images[0] ?? null } : null;
      }),
      lightSets: (key) => read(key, (state) => state.sets),
      collisionWorld: (key) => read(key, (_, view) => view.collisionWorldOf()),
      collisionWithin: ({ environment, bound }) => read(environment, (
        _,
        view,
      ) => view.solids.within(bound, view.original?.solids.base())),
      ground: ({ environment, ...point }) => read(environment, (
        _,
        view,
        tell,
      ) => {
        layer(view, point.spaceId);
        return view.groundOf(point.spaceId)(point, tell);
      }),
      supports: ({ environment, spaceId, kind }) => read(environment, (
        _,
        view,
      ) => {
        layer(view, spaceId);
        return view.supportsOf(spaceId, kind);
      }),
      roomFaces: ({ environment, spaceId }) => read(environment, (_, view) => {
        layer(view, spaceId);
        return view.readRoomFaces(spaceId);
      }),
      roomViews: ({ environment, spaceId, ...limits }) => read(environment, (
        state,
        view,
        tell,
      ) => {
        layer(view, spaceId);
        return roomViews(state, spaceId, limits, tell);
      }),
      walkable: ({ environment, spaceId, agent }) => ask(environment, (
        view,
      ): Result<IAutoMovieEnvironmentWalkable> => {
        const selected = environmentAttempt("environment.walkable", () => {
          const space = layer(view, spaceId);
          const frame: IAutoMovieRigidTransform | undefined = space.frame;
          return {
            spaceId,
            agent,
            patches: [...view.patchesOf(spaceId)],
            portals: [...view.portalsOf(spaceId)],
            ...(frame ? { frame } : {}),
          };
        });
        const input = selected.value;
        if (input === null) return unanswered(selected);
        return request.run({}, (context) => navigation(context, { input }));
      }),
      routeGraph: (key) => read(key, (state) => ({ portals: state.portals, links: state.links })),
      linkRoute({ environment, from, to, body, resolveSite, fluidDepth, onLinkOpened }) {
        const resolved = resolve(environment);
        if (resolved.value === null) return unanswered(resolved);
        const { anchorOf, waterQueryOf, linkRouteGraphOf } = resolved.value;
        const prepared = linkRouteGraphOf();
        const lookupSite =
          resolveSite ??
          ((ref): IAutoMovieVector3 | null =>
            anchorOf([...ref.thing, ref.site])?.frame.position ?? null);
        const planned = planLinkRoute(
          {
            graph: prepared.graph,
            from,
            to,
            body,
            resolveSite: lookupSite,
            fluidDepth: fluidDepth ?? ((section, link) => waterQueryOf()?.fluidDepth(section, link) ?? null),
            ...(onLinkOpened ? { onLinkOpened } : {}),
          },
          prepared,
        );
        return beside<planLinkRoute.IRoute, Told | planLinkRoute.IError>(resolved, planned);
      },
      route({ environment, at = 0, states = [], ...asked }) {
        const result = resolve(environment);
        if (result.value === null) return unanswered(result);
        const { state, modelOf, moves: moveThings, placementOf, movingGrounds } = result.value;
        const errors: Told[] = result.success ? [] : [...result.errors];
        const warnings: Told[] = [...(result.warnings ?? [])];
        const selected: Result<ReturnType<IPlace["moves"]>> = environmentAttempt("environment.route",
          (tell) => moveThings(states, at, tell));
        if (!selected.success) errors.push(...selected.errors);
        if (selected.warnings) warnings.push(...selected.warnings);
        const moved = new Map<string, readonly IAutoMovieEnvironmentCollisionShape[]>();
        // A mechanism whose state cannot be read stands as it is declared.
        const moves = selected.value ?? [];
        for (const { path, state: joints, frame } of moves) {
          const placement: IAutoMovieCompiledEnvironment["placements"][number] = placementOf(path)!;
          const grounds: readonly IEnvironmentState.IGround[] = movingGrounds(placement.id);
          const model = placement.model && modelOf(placement.model);
          const shapes = stand({ ...placement, model, ...(frame && { frame }) }, joints, grounds);
          if (!shapes.success) errors.push(...shapes.errors);
          if (shapes.warnings) warnings.push(...shapes.warnings);
          if (shapes.value !== null) moved.set(placement.id, shapes.value);
        }
        // The scene holds the second already, so equal scenes share one plan.
        const scene = environmentScene(state, at, moved);
        const plan = request.run({}, (context) => way(context, { input: { ...asked, scene } }));
        // The planner tells what is wrong in its own answer, so a plan without one gave nothing.
        if (plan.warnings) warnings.push(...plan.warnings);
        const answer = plan.success ? plan.value : { success: false as const, value: null, errors: plan.errors };
        return beside<IAutoMovieRoutePlan.IRoute, Told | IAutoMovieGeometryError | IAutoMovieRouteError>(
          errors.length ? { success: false, value: null, errors, warnings } : { success: true, value: null, warnings },
          answer,
        );
      },
      fixture: ({ environment, path }) => read(environment, (state) => {
        const fixture = pathValue(state.fixtures, path);
        if (!fixture) throw new RangeError("Unknown fixture path");
        return fixture;
      }),
      track: ({ environment, path }) => read(environment, (state) => {
        const track = pathValue(state.tracks, path);
        if (!track) throw new RangeError("Unknown track path");
        return track;
      }),
      prepare: ({ environment, ...input }) => ask(environment, (
        view,
      ): Result<IAutoMovieEnvironmentReader> =>
        environmentAttempt("environment.prepare", (tell) =>
          environmentReader(view.state, input, tell, view))),
    };
    return { environment, waters: (key: Key) => read(key, (state) => state.waters ?? []) };

    /** Copy a kept layout into a snapshot, which finds the kept one again when a question names it. */
    function compile(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IAutoMovieCompiledEnvironment> {
      const kept: Result<IRetained> = retain(key);
      return snapshotOf(kept);
    }

    function pose(
      { environment, states = [], at = 0, released = [] }: IAutoMovieCompilerEnvironment.IPose,
    ): Result<IAutoMovieCompiledEnvironment> {
      const current = resolve(environment);
      if (current.value === null) return unanswered(current);
      const original = current.value.original ?? current.value;
      const selected = environmentAttempt("environment.pose", (tell) => {
        if (!Number.isFinite(at)) throw new EnvironmentFault(["at"], "Expected a finite scene second.");
        return original.moves(states, at, tell);
      });
      const errors: Told[] = selected.success ? [] : [...selected.errors];
      const warnings: Told[] = [];
      const postures = new Map<string, IEnvironmentInput.IPosture>();
      if (selected.value?.length) {
        for (const { path, state, frame } of selected.value) {
          const placement = original.placementOf(path);
          if (!placement?.model) continue;
          const reader = request.model.prepare(original.modelOf(placement.model), { tables: ["pose"], sites: [] });
          hear(reader);
          if (!reader.value) continue;
          const sample = reader.value.read({ type: "pose", state });
          hear(sample);
          if (sample.value) postures.set(placement.id, { sample: sample.value, frame });
        }
      }
      const heard: Result<null> = errors.length
        ? { success: false, value: null, errors, warnings }
        : { success: true, value: null, warnings };
      if (!postures.size && !released.length)
        return snapshotOf(beside<IRetained, Told>(heard, { ...current, value: original }));
      const input = postures.size ? { ...original.input, postures } : original.input;
      const result = request.run({}, (context) => {
        const baseKey = !postures.size && input.key !== undefined ? input.key : context.digest(environmentKey(input));
        if (!released.length) return place(context, { input: { input, key: baseKey } });
        const retained = !postures.size && typeof environment === "object" && "key" in environment;
        const key = context.digest({ baseKey, released, retained });
        return place(context, { input: { input, key,
          release: { baseKey, ids: released, ...(retained && { retained: original.state }) },
        } });
      });
      if (result.value === null)
        return beside<IAutoMovieCompiledEnvironment, Told>(heard, unanswered(result));
      const value: IRetained = { ...original, ...result.value, original };
      const updated = beside<IRetained, Told>(heard, { ...result, value });
      return snapshotOf(typeof environment === "object" && "key" in environment
        ? updated : beside<IRetained, Told>(original.dependencies, updated));

      function hear(result: IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>): void {
        const dependency = (cause: IAutoMovieCompilerFinding): Told =>
          ({ ...cause, kind: "dependency", causes: [cause] });
        if (!result.success) errors.push(...result.errors.map(dependency));
        if (result.warnings) warnings.push(...result.warnings.map(dependency));
      }
    }

    function snapshotOf(kept: Result<IRetained>): Result<IAutoMovieCompiledEnvironment> {
      if (kept.value === null) return unanswered(kept);
      const { state: { layout }, modelOf } = kept.value;
      // A snapshot answers only for the requested operation. The caller already
      // received the layout findings from compile, unlike a lookup by name.
      const snapshot: IAutoMovieCompiledEnvironment = new RetainedSnapshot(
        {
          id: layout.id,
          scope: copyPlainContent(layout.scope),
          spaces: copyPlainContent(layout.spaces),
          key: layout.key,
          placements: layout.placements.map(({ model, ...rest }) => ({
            ...copyPlainContent(rest),
            model: model && modelOf(model),
          })),
        },
        kept.value,
      );
      return { ...kept, value: snapshot };
    }

    /** Lay out within one request, so that the store gives up no model before the layout has read it. */
    function retain(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IRetained> {
      const laid: { answer?: Result<IRetained> } = {};
      const asked = request.run<null, AutoMovieEnvironmentFindingKind>(
        {},
        () => {
          laid.answer = assemble(key);
          return { success: true, value: null };
        },
      );
      return laid.answer ?? unanswered(asked);
    }

    function assemble(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IRetained> {
      const local = typeof key === "object" && "type" in key ? key : undefined;
      const bound = local ? request.with(local) : request;
      const selection: IAutoMovieCompilerSelection<"environment"> = typeof key === "string"
        ? { target: "environment", id: key }
        : "target" in key
          ? key
          : { target: "environment", id: key.id };
      const data = environmentInput(bound, selection, source, resolveSpace, resolvePartUse, kinds);
      if (data.value === null)
        return {
          success: false,
          value: null,
          errors: data.success ? [] : data.errors,
          ...(data.warnings?.length ? { warnings: data.warnings } : {}),
        };
      const input = data.value;
      const result = bound.run({ selection }, (context) =>
        place(context, {
          input: { input, key: input.key ?? context.digest(environmentKey(input)) },
        }),
      );
      const errors = [
        ...data.success ? [] : data.errors,
        ...result.success ? [] : result.errors,
      ];
      const warnings = [...(data.warnings ?? []), ...(result.warnings ?? [])];
      const heard = warnings.length ? { warnings } : {};
      if (result.value === null) return { success: false, value: null, errors, ...heard };
      // Few questions hand a model out, so the first of them finds the publications.
      let models: IPathTree<string, IAutoMovieModelPublication> | undefined;
      const value: IRetained = {
        ...result.value,
        input,
        dependencies: { ...data, value: null },
        modelOf: (kept) => {
          if (!models) {
            models = { next: new Map() };
            for (const member of [input, ...(input.layouts ?? []).map((layout) => layout.input)])
              for (const { publication } of pathValues(member.models))
                pathNode(models, handleOf(publication)).value = publication;
            for (const { model: { publication } } of input.parts ?? [])
              pathNode(models, handleOf(publication)).value = publication;
          }
          return pathValue(models, handleOf(kept))!;
        },
      };
      return errors.length
        ? { success: false, value, errors, ...heard }
        : { success: true, value, ...heard };
    }

    /** Place the solids and the grounds of a placed model with its joints at a state. */
    function stand(
      { id, frame, model, anchoredParts }: IAutoMovieCompiledEnvironment["placements"][number],
      state: IAutoMovieModelReader.IState,
      grounds: readonly IEnvironmentState.IGround[],
    ): Result<readonly IAutoMovieEnvironmentCollisionShape[]> {
      if (model === null) return { success: true, value: [] };
      const errors: Told[] = [];
      const warnings: Told[] = [];
      const dependency = (cause: IAutoMovieCompilerFinding): Told =>
        ({ ...cause, kind: "dependency", causes: [cause] });
      function hear(result: IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>): void {
        if (!result.success) errors.push(...result.errors.map(dependency));
        if (result.warnings) warnings.push(...result.warnings.map(dependency));
      }
      function result(value: readonly IAutoMovieEnvironmentCollisionShape[] | null): Result<readonly IAutoMovieEnvironmentCollisionShape[]> {
        const heard = warnings.length ? { warnings } : {};
        return value === null || errors.length
          ? { success: false, value, errors, ...heard }
          : { success: true, value, ...heard };
      }
      const rest = request.model.product(model, { type: "solids" });
      hear(rest);
      if (rest.value === null) return result(null);
      const parts: readonly string[] = Object.keys(rest.value);
      if (!parts.length && !grounds.length) return result([]);
      const reader = request.model.prepare(model, {
        tables: grounds.length ? ["solids", "pose"] : ["solids"],
        sites: [],
      });
      hear(reader);
      if (reader.value === null) return result(null);
      const { surfaces, substances, material } = model.model;
      const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
      // Every part is asked at one state, so what is wrong with the state comes with each.
      // A batch can repeat a single invalid pose on every solid and its support.
      // Keep distinct causes and source locations in first-observed order.
      const heard = new Set<string>();
      // One batch poses the model once for all of them and for the sites of the grounds.
      const reads: readonly IAutoMovieResult<IAutoMovieModelReader.ISample, IAutoMovieCompilerFinding, IAutoMovieModelReader.ISample | null>[] = reader.value.batch([
        ...parts.map((part) => ({ type: "solids" as const, state, parts: [part] })),
        ...(grounds.length ? [{ type: "pose" as const, state }] : []),
      ]);
      for (const read of reads) {
        for (const finding of [...(read.success ? [] : read.errors), ...(read.warnings ?? [])]) {
          const key = JSON.stringify(finding);
          if (heard.has(key)) continue;
          heard.add(key);
          (finding.severity === "warning" ? warnings : errors).push(dependency(finding));
        }
      }
      for (const [i, part] of parts.entries()) {
        const read = reads[i]!;
        const drawn = read.value?.type === "solids" ? read.value.solids : [];
        for (const [index, shape] of drawn.entries())
          shapes.push(environmentShape(id, part, index, frame, shape, anchoredParts.includes(part), surfaces[part] ?? material, substances));
      }
      const solids = result(shapes);
      if (!grounds.length) return solids;
      // What is wrong with the state stands with the solids already.
      const posed = reads[parts.length]!.value;
      const sites = posed?.type === "pose" ? posed.affordances : [];
      return beside<readonly IAutoMovieEnvironmentCollisionShape[], Told>(
        solids,
        request.run({}, (context) => {
          const laid = environmentAttempt("environment.route", () =>
            grounds.flatMap((ground) => {
              const patch = layGround(ground, frame, sites);
              return patch
                ? [groundShape(patch, (content) => context.digest(content))]
                : [];
            }),
          );
          return { ...laid, value: [...shapes, ...(laid.value ?? [])] };
        }),
      );
    }

    function resolve(key: Key): Result<IRetained> {
      if (typeof key === "string" || !("key" in key)) return retain(key);
      const entry: IRetained | undefined = RetainedSnapshot.read(key);
      if (entry && key.key === entry.state.layout.key)
        return { success: true, value: entry };
      return {
        success: false,
        value: null,
        errors: [
          familyFinding(
            "environment.snapshot",
            "reference",
            [],
            null,
            "Unknown environment occurrence.",
            "Use this compiler's retained environment.",
          ),
        ],
      };
    }

    function read<Value>(
      key: Key, operation: (
        state: IEnvironmentState,
        view: IRetained,
        tell: (fault: EnvironmentFault) => void,
      ) => Value,
    ): Result<Value> {
      return ask(key, (view) =>
        environmentAttempt("environment.read", (tell) =>
          copyPlainContent(operation(view.state, view, tell)),
        ),
      );
    }

    /** Answer about an environment, with what is wrong in it before what the question met. */
    function ask<Value>(
      key: Key,
      answer: (view: IRetained) => Result<Value>,
    ): Result<Value> {
      const result = resolve(key);
      return result.value === null
        ? unanswered(result)
        : beside<Value, Told>(result, answer(result.value));
    }

    function layer(
      view: IPlace,
      spaceId: string,
    ): IEnvironmentState["layout"]["spaces"][number] {
      const found = view.spaceOf(spaceId);
      if (!found) throw new RangeError(`Unknown layer ${spaceId}`);
      return found;
    }
  }
}

/** What tells one publication of a model from another. Its key leaves both labels out. */
function handleOf(
  { key, model }: IAutoMovieModelPublication,
): readonly string[] {
  return [key, model.id, model.name];
}
