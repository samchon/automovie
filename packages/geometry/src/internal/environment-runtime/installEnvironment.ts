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
  IAutoMovieEnvironmentSight,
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
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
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
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentAttempt } from "./environmentAttempt";
import { environmentElementResults } from "./environmentElementResults";
import { environmentFaults } from "./environmentFaults";
import { environmentFinding } from "./environmentFinding";
import { environmentGround } from "./environmentGround";
import { environmentInput } from "./environmentInput";
import { environmentKey } from "./environmentKey";
import { environmentLooks } from "./environmentLooks";
import { environmentReader } from "./environmentReader";
import { environmentReport } from "./environmentReport";
import { environmentScene } from "./environmentScene";
import { environmentShape } from "./environmentShape";
import { environmentSight } from "./environmentSight";
import { environmentStates } from "./environmentStates";
import { firstBlock } from "./firstBlock";
import { groundShape } from "./groundShape";
import { jointClearances } from "./jointClearances";
import { layGround } from "./layGround";
import { mechanismMoves } from "./mechanismMoves";
import { planLinkRoute } from "./planLinkRoute";
import { readEnvironmentSource } from "./readEnvironmentSource";
import type { readEnvironmentSpace } from "./readEnvironmentSpace";
import { roomFaces } from "./roomFaces";
import { roomViews } from "./roomViews";
import { sameImage } from "./sameImage";
import { terrainDrawing } from "./terrainDrawing";
import { walkableRegions } from "./walkableRegions";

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
    readonly state: IEnvironmentState;
    readonly moves: ReturnType<typeof mechanismMoves>;
    /** Its solids near a box, indexed at the first question for them. */
    readonly within: ReturnType<typeof collisionIndex<IEnvironmentState["collisions"][number]>>;
    /** The ground of one of its layers, prepared at the first question for it. */
    readonly groundOf: (spaceId: string) => ReturnType<typeof environmentGround>;
  }
  interface IRetained extends IPlace {
    /**
     * The compiler's own publication, which can be asked for more, in place of the copy
     * that the kept layout holds.
     */
    readonly modelOf: (kept: IAutoMovieModelPublication) => IAutoMovieModelPublication;
  }
  /** A placement that a route may move, with the grounds that move with it. */
  interface IStanding {
    readonly placement: IAutoMovieCompiledEnvironment["placements"][number];
    readonly grounds: readonly IEnvironmentState.IGround[];
  }
  /** An input of a layout behind the digest of its key, so that no record holds the models. */
  interface IAsked {
    readonly input: IEnvironmentInput;
    readonly key: string;
  }
  const retainedSlot: symbol = Symbol("environment.snapshot");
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
      if (!next || prev.contentKey !== next.contentKey || prev.frameKey !== next.frameKey)
        return false;
    }
    return (
      sameList(before.state.drawings, after.state.drawings) &&
      sameList(before.state.terrain, after.state.terrain) &&
      sameList(before.state.patches, after.state.patches) &&
      sameList(before.state.grounds, after.state.grounds) &&
      sameList(before.state.rooms, after.state.rooms) &&
      sameList(before.state.sweeps.leaves, after.state.sweeps.leaves) &&
      sameList(before.state.sweeps.obstacles, after.state.sweeps.obstacles) &&
      before.state.instanceModels === after.state.instanceModels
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
      const { input } = asked.input;
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
      const warnings = environmentLooks(input.source, input.kinds);
      for (const { path, input: child } of input.layouts ?? [])
        for (const warning of environmentLooks(child.source, child.kinds))
          warnings.push({ ...warning, segments: ["space", ...path, "layout", ...warning.segments] });
      const heard = warnings.length ? { warnings } : {};
      const built = elements(context, asked);
      if (!built.success) errors.push(...built.errors);
      if (built.value === null)
        return { success: false, value: null, errors, ...heard };
      const sights = evaluateDeclaredSights(input, built.value.state, errors);
      const value: IEnvironmentState = sights.length > 0 ? { ...built.value.state, sights } : built.value.state;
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
        let solids: IPlace["within"] | undefined;
        let preparedMoves: IPlace["moves"] | undefined;
        const grounds: Map<string, ReturnType<IPlace["groundOf"]>> = new Map();
        const spaceFrames: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(
          state.layout.spaces.flatMap((s) => (s.frame ? [[s.id, s.frame] as const] : [])),
        );
        const value: IPlace = {
          state,
          moves: (asked, tell) => {
            if (!asked.length) return [];
            preparedMoves ??= mechanismMoves(state.mechanism);
            return preparedMoves(asked, tell);
          },
          within: (bound) => (solids ??= collisionIndex(state.collisions))(bound),
          groundOf: (spaceId) => {
            let known = grounds.get(spaceId);
            if (!known)
              grounds.set(
                spaceId,
                (known = environmentGround(
                  state.patches,
                  new Set([spaceId]),
                  spaceFrames.size > 0 ? spaceFrames : undefined,
                )),
              );
            return known;
          },
        };
        return laid.success ? { ...laid, value } : { ...laid, value };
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
  return (
    request: IAutoMovieCompilerRequest,
  ): IAutoMovieCompilerEnvironment => {
    return {
      compile,
      firstBlock: (input) => request.run({}, (context) => passage(context, { input })),
      firstTouch: (input) => request.run({}, (context) => touch(context, { input })),
      anchor: ({ environment, path }) => read(environment, (state) => find(state.anchors, path)),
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
        { state },
      ): Result<readonly IAutoMovieCompilerEnvironment.IDraw[]> => {
        const drawings = new Map(state.drawings.map((row) => [row.placement, row]));
        const errors: Told[] = [];
        for (const input of state.terrain) {
          const draw = request.run({}, (context) => terrain(context, { input }));
          if (draw.value !== null) drawings.set(input.placement, draw.value);
          if (!draw.success) errors.push(...draw.errors);
        }
        // A ground that cannot be drawn is told, and everything else is drawn.
        const value = copyPlainContent(state.layout.placements.flatMap((
          { id },
        ) => drawings.get(id) ?? []));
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
      collisionWorld: (key) => read(key, (state) => ({
        key: state.worldKey, anchored: state.collisions.filter((s) => s.anchored),
        movable: state.collisions.filter((s) => !s.anchored),
      })),
      collisionWithin: ({ environment, bound }) => read(environment, (
        _,
        view,
      ) => view.within(bound)),
      ground: ({ environment, ...point }) => read(environment, (
        state,
        { groundOf },
        tell,
      ) => {
        layer(state, point.spaceId);
        return groundOf(point.spaceId)(point, tell);
      }),
      supports: ({ environment, spaceId, kind }) => read(environment, (
        state,
      ) => {
        layer(state, spaceId);
        return state.patches.filter((p) => p.support.spaceId === spaceId && (!kind || p.support.kind === kind))
          .map((p) => p.support);
      }),
      roomFaces: ({ environment, spaceId }) => read(environment, (state) => {
        layer(state, spaceId);
        return roomFaces(state, spaceId);
      }),
      roomViews: ({ environment, spaceId, ...limits }) => read(environment, (
        state,
        _,
        tell,
      ) => {
        layer(state, spaceId);
        return roomViews(state, spaceId, limits, tell);
      }),
      walkable: ({ environment, spaceId, agent }) => ask(environment, (
        { state },
      ): Result<IAutoMovieEnvironmentWalkable> => {
        const selected = environmentAttempt("environment.walkable", () => {
          layer(state, spaceId);
          const frame: IAutoMovieRigidTransform | undefined = state.layout.spaces.find((s) => s.id === spaceId)?.frame;
          return {
            spaceId,
            agent,
            patches: state.patches.filter((p) => p.support.spaceId === spaceId),
            portals: state.portals.filter((p) => p.spaceId === spaceId),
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
        const { state } = resolved.value;
        let anchorPositions: Map<string, IAutoMovieVector3> | undefined;
        const lookupSite =
          resolveSite ??
          ((ref): IAutoMovieVector3 | null => {
            if (!anchorPositions) {
              anchorPositions = new Map();
              for (const anchor of state.anchors)
                anchorPositions.set(JSON.stringify(anchor.path), anchor.frame.position);
            }
            return anchorPositions.get(JSON.stringify([...ref.thing, ref.site])) ?? null;
          });
        const planned = planLinkRoute({
          graph: { portals: state.portals, links: state.links },
          from,
          to,
          body,
          resolveSite: lookupSite,
          ...(fluidDepth ? { fluidDepth } : {}),
          ...(onLinkOpened ? { onLinkOpened } : {}),
        });
        const envErrors = resolved.success ? [] : resolved.errors;
        const envWarnings = resolved.warnings;
        if (!envErrors.length && !envWarnings?.length) return planned;
        if (planned.success) {
          return envErrors.length
            ? {
                success: false,
                value: planned.value,
                errors: envErrors,
                ...(envWarnings?.length ? { warnings: envWarnings } : {}),
              }
            : {
                success: true,
                value: planned.value,
                ...(envWarnings?.length ? { warnings: envWarnings } : {}),
              };
        }
        return {
          success: false,
          value: planned.value,
          errors: [...envErrors, ...planned.errors],
          ...(envWarnings?.length ? { warnings: envWarnings } : {}),
        };
      },
      route({ environment, at = 0, states = [], ...asked }) {
        const result = resolve(environment);
        if (result.value === null) return unanswered(result);
        const { state, modelOf, moves: moveThings } = result.value;
        const errors: Told[] = result.success ? [] : [...result.errors];
        const selected: Result<ReturnType<IPlace["moves"]>> = environmentAttempt("environment.route", (
          tell,
        ) => {
          const held = states.length
            ? [...environmentStates([...state.layout.placements, ...state.mechanism.ways], states, at)]
            : [];
          return moveThings(held.map((
            [{ path }, joints],
          ) => ({ path, state: joints })), tell);
        });
        if (!selected.success) errors.push(...selected.errors);
        const moved = new Map<string, readonly IAutoMovieEnvironmentCollisionShape[]>();
        // A mechanism whose state cannot be read stands as it is declared.
        const moves = selected.value ?? [];
        const standing: IPathTree<string, IStanding> = { next: new Map() };
        if (moves.length) {
          const grounds: Map<string, IEnvironmentState.IGround[]> = new Map();
          for (const ground of state.grounds) {
            const row = grounds.get(ground.entryId);
            if (row) row.push(ground);
            else grounds.set(ground.entryId, [ground]);
          }
          for (const placement of state.layout.placements)
            pathNode(standing, placement.path).value ??= { placement, grounds: grounds.get(placement.id) ?? [] };
        }
        for (const { path, state: joints, frame } of moves) {
          const { placement, grounds } = pathValue(standing, path)!;
          const model = placement.model && modelOf(placement.model);
          const shapes = stand({ ...placement, model, ...(frame && { frame }) }, joints, grounds);
          if (!shapes.success) errors.push(...shapes.errors);
          if (shapes.value !== null) moved.set(placement.id, shapes.value);
        }
        // The scene holds the second already, so equal scenes share one plan.
        const scene = environmentScene(state, at, moved);
        const plan = request.run({}, (context) => way(context, { input: { ...asked, scene } }));
        // The planner tells what is wrong in its own answer, so a plan without one gave nothing.
        const answer = plan.success ? plan.value : { ...plan, value: null };
        return errors.length ? beside<IAutoMovieRoutePlan.IRoute, Told | IAutoMovieGeometryError | IAutoMovieRouteError>(
          { success: false, value: null, errors }, answer) : answer;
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
        { state },
      ): Result<IAutoMovieEnvironmentReader> =>
        environmentAttempt("environment.prepare", (tell) => environmentReader(state, input, tell))),
    };

    /** Copy a kept layout into a snapshot, which finds the kept one again when a question names it. */
    function compile(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IAutoMovieCompiledEnvironment> {
      const kept: Result<IRetained> = retain(key);
      if (kept.value === null) return unanswered(kept);
      const { state: { layout }, modelOf } = kept.value;
      const snapshot: IAutoMovieCompiledEnvironment = {
        id: layout.id,
        scope: copyPlainContent(layout.scope),
        spaces: copyPlainContent(layout.spaces),
        key: layout.key,
        placements: layout.placements.map(({ model, ...rest }) => ({
          ...copyPlainContent(rest),
          model: model && modelOf(model),
        })),
      };
      Object.defineProperty(snapshot, retainedSlot, {
        value: kept.value,
        enumerable: false,
        configurable: false,
        writable: false,
      });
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
      const rest = request.model.product(model, { type: "solids" });
      if (rest.value === null)
        return dependent(rest.success ? [] : rest.errors);
      const parts: readonly string[] = Object.keys(rest.value);
      if (!parts.length && !grounds.length) return { success: true, value: [] };
      const reader = request.model.prepare(model, {
        tables: grounds.length ? ["solids", "pose"] : ["solids"],
        sites: [],
      });
      if (reader.value === null)
        return dependent(reader.success ? [] : reader.errors);
      const { surfaces, substances, material } = model.model;
      const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
      // Every part is asked at one state, so what is wrong with the state comes with each.
      const errors: Map<string, IAutoMovieCompilerFinding> = new Map();
      // One batch poses the model once for all of them and for the sites of the grounds.
      const reads: readonly IAutoMovieResult<IAutoMovieModelReader.ISample, IAutoMovieCompilerFinding, IAutoMovieModelReader.ISample | null>[] = reader.value.batch([
        ...parts.map((part) => ({ type: "solids" as const, state, parts: [part] })),
        ...(grounds.length ? [{ type: "pose" as const, state }] : []),
      ]);
      for (const [i, part] of parts.entries()) {
        const read = reads[i]!;
        if (!read.success)
          for (const error of read.errors)
          errors.set(JSON.stringify([error.segments, error.reason]), error);
        const drawn = read.value?.type === "solids" ? read.value.solids : [];
        for (const [index, shape] of drawn.entries())
          shapes.push(environmentShape(id, part, index, frame, shape, anchoredParts.includes(part), surfaces[part] ?? material, substances));
      }
      if (grounds.length) {
        const poseRead = reads[parts.length]!;
        if (!poseRead.success)
          for (const error of poseRead.errors)
            errors.set(JSON.stringify([error.segments, error.reason]), error);
      }
      const solids: Result<readonly IAutoMovieEnvironmentCollisionShape[]> = errors.size
        ? { ...dependent([...errors.values()]), value: shapes }
        : { success: true, value: shapes };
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

    function dependent(
      errors: readonly IAutoMovieCompilerFinding[],
    ): IAutoMovieResult.IFailure<null, Told> {
      return {
        success: false,
        value: null,
        errors: errors.map((error) => ({
          ...error,
          kind: "dependency",
          causes: [error],
        })),
      };
    }

    function resolve(key: Key): Result<IRetained> {
      if (typeof key === "string" || !("key" in key)) return retain(key);
      const entry: IRetained | undefined = Object.hasOwn(key, retainedSlot)
        ? (Reflect.get(key, retainedSlot) as IRetained)
        : undefined;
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

    function layer(state: IEnvironmentState, spaceId: string): void {
      if (!state.layout.spaces.some((s) => s.id === spaceId))
        throw new RangeError(`Unknown layer ${spaceId}`);
    }

    function find(
      anchors: readonly IAutoMovieEnvironmentAnchor[],
      path: IAutoMovieEnvironmentAnchor["path"],
    ): IAutoMovieEnvironmentAnchor {
      const result = anchors.find(
        (a) => a.path.length === path.length && a.path.every((p, i) => p === path[i]),
      );
      if (!result)
        throw new RangeError(`Unknown anchor ${JSON.stringify(path)}`);
      return result;
    }
  };
}

/** What tells one publication of a model from another. Its key leaves both labels out. */
function handleOf(
  { key, model }: IAutoMovieModelPublication,
): readonly string[] {
  return [key, model.id, model.name];
}

/**
 * Evaluate declared sight demands on a compiled environment layout in deterministic order.
 *
 * Performs zero visibility work when neither the environment nor any nested layout declares
 * `sights`. Broken and undecided demands emit ordered findings carrying measured share,
 * conservative bounds and primary blocker while keeping the compiled layout intact.
 */
/**
 * Evaluate declared `sights` on the environment declaration, space hierarchy, child layouts
 * and nested layout spaces through `environmentSight`, performing zero visibility work when
 * no sight demand is declared.
 *
 * Returns all evaluated (non-skipped) sight answers—including `"met"` answers—so callers can
 * inspect share, conservative bounds and primary blocker. Selects at most one owning building
 * layer per demand to prevent cross-layer local ID collisions, supplies per-opening leaf states
 * (`open` / `closed-opaque` / `closed-transparent`), skips transparent surfaces (`opacity < 1`),
 * and widens conservative lower bounds to `0` when unsupported opaque shapes (`capsule` / `hull`)
 * overlap the sight volume instead of falsely proving hidden at empty AABB corners.
 */
function evaluateDeclaredSights(
  input: IEnvironmentInput,
  state: IEnvironmentState,
  errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[],
): readonly environmentSight.IAnswer[] {
  interface IQueuedSight {
    readonly demand: IAutoMovieEnvironmentSight;
    readonly segments: readonly (string | number)[];
    readonly activeState: Readonly<Record<string, string>>;
  }
  const queued: IQueuedSight[] = [];
  const scopeTuple = (
    prefix: readonly string[],
    path: readonly [string, ...string[]],
  ): readonly [string, ...string[]] =>
    prefix.length === 0 ? path : [prefix[0]!, ...prefix.slice(1), ...path];
  const scopeDemand = (
    prefix: readonly string[],
    demand: IAutoMovieEnvironmentSight,
  ): IAutoMovieEnvironmentSight =>
    prefix.length === 0
      ? demand
      : {
          ...demand,
          from: scopeTuple(prefix, demand.from),
          to: scopeTuple(prefix, demand.to),
        };
  const collectQueued = (
    current: IEnvironmentInput,
    prefix: readonly string[],
    sourcePrefix: readonly (string | number)[],
    inheritedChoices: Readonly<Record<string, string>> | undefined,
  ): void => {
    const activeState: Readonly<Record<string, string>> =
      current.source.choices ?? inheritedChoices ?? {};
    const ownSights = current.source.sights;
    if (ownSights && ownSights.length > 0) {
      for (let i: number = 0; i < ownSights.length; ++i) {
        queued.push({
          demand: scopeDemand(prefix, ownSights[i]!),
          segments: [...sourcePrefix, "sights", i],
          activeState,
        });
      }
    }
    const ownSpaceSights = current.spaceSights;
    if (ownSpaceSights && ownSpaceSights.length > 0) {
      for (const item of ownSpaceSights) {
        queued.push({
          demand: scopeDemand(prefix, item.demand),
          segments: [...sourcePrefix, ...item.segments],
          activeState,
        });
      }
    }
    for (const { path, input: child } of current.layouts ?? []) {
      collectQueued(
        child,
        [...prefix, ...path],
        [...sourcePrefix, "space", ...path, "layout"],
        current.source.choices ?? inheritedChoices,
      );
    }
  };
  collectQueued(input, [], [], undefined);
  if (queued.length === 0) return [];

  type Placement = IEnvironmentState["layout"]["placements"][number];
  const placementByPath = new Map<string, Placement>();
  const placementById = new Map<string, Placement>();
  for (const p of state.layout.placements) {
    placementByPath.set(JSON.stringify(p.path), p);
    placementById.set(p.id, p);
  }
  const spaceByPath = new Map<string, IEnvironmentState["layout"]["spaces"][number]>();
  for (const s of state.layout.spaces) spaceByPath.set(JSON.stringify(s.path), s);
  const spaceBoundsById = new Map<string, IAutoMovieWorldBounds>();
  for (const patch of state.patches) {
    const sid: string = patch.support.spaceId;
    let cur = spaceBoundsById.get(sid);
    for (const pt of patch.support.boundary) {
      const topY: number = pt.y + (patch.headroom ?? 0);
      if (!cur) {
        cur = {
          min: { x: pt.x, y: pt.y, z: pt.z },
          max: { x: pt.x, y: topY, z: pt.z },
        };
        spaceBoundsById.set(sid, cur);
      } else {
        cur = {
          min: {
            x: Math.min(cur.min.x, pt.x),
            y: Math.min(cur.min.y, pt.y),
            z: Math.min(cur.min.z, pt.z),
          },
          max: {
            x: Math.max(cur.max.x, pt.x),
            y: Math.max(cur.max.y, topY),
            z: Math.max(cur.max.z, pt.z),
          },
        };
        spaceBoundsById.set(sid, cur);
      }
    }
  }
  const anchorByPath = new Map<string, IAutoMovieEnvironmentAnchor>();
  for (const a of state.anchors) anchorByPath.set(JSON.stringify(a.path), a);

  // Identify transparent surfaces (`opacity < 1`) per `(placement, part)` and whole placement.
  const transparentParts = new Set<string>();
  const placementFullyTransparent = new Map<string, boolean>();
  for (const { placement, model } of state.drawings) {
    const transparentMats = new Set<string>();
    for (const mat of model.materials) {
      if (mat.opacity < 1) transparentMats.add(mat.id);
    }
    if (transparentMats.size === 0) {
      if (model.parts.length > 0) placementFullyTransparent.set(placement, false);
      continue;
    }
    let allTransparent: boolean = model.parts.length > 0;
    for (const part of model.parts) {
      if (part.material !== null && transparentMats.has(part.material)) {
        transparentParts.add(`${placement}\0${part.id}`);
      } else {
        allTransparent = false;
      }
    }
    placementFullyTransparent.set(placement, allTransparent);
  }

  // Index building layers by qualified owner ID and compute per-layer opening states lazily.
  const layersByOwner = new Map<string, IAutoMovieSpaceLayer>();
  for (const layer of state.layers) layersByOwner.set(layer.id, layer);
  const openingStatesByLayer = new Map<
    string,
    ReadonlyMap<string, "open" | "closed-opaque" | "closed-transparent">
  >();
  const getOpeningStates = (
    layer: IAutoMovieSpaceLayer,
  ): ReadonlyMap<string, "open" | "closed-opaque" | "closed-transparent"> => {
    const cached = openingStatesByLayer.get(layer.id);
    if (cached !== undefined) return cached;
    const openPassages = new Set<string>();
    for (const conn of layer.connectors) {
      if (conn.kind === "passage") openPassages.add(conn.id);
    }
    const fillByBase = new Map<string, string>();
    for (const opening of layer.openings) {
      if (opening.fill !== null) fillByBase.set(opening.id, opening.fill);
    }
    const map = new Map<string, "open" | "closed-opaque" | "closed-transparent">();
    for (const opening of layer.openings) {
      const stripped: string = opening.id.replace(/\/\d+$/, "");
      const baseFill: string | null =
        opening.fill ?? fillByBase.get(stripped) ?? null;
      if (baseFill === null || openPassages.has(baseFill)) {
        map.set(opening.id, "open");
      } else {
        const placementId: string = `${layer.id}/${baseFill}`;
        map.set(
          opening.id,
          placementFullyTransparent.get(placementId) === true
            ? "closed-transparent"
            : "closed-opaque",
        );
      }
    }
    openingStatesByLayer.set(layer.id, map);
    return map;
  };

  const layerOwnerForSpace = (spaceId: string | null | undefined): IAutoMovieSpaceLayer | undefined => {
    if (!spaceId) return undefined;
    let best: IAutoMovieSpaceLayer | undefined;
    for (const [owner, layer] of layersByOwner) {
      if (spaceId.startsWith(`${owner}/`) && (!best || owner.length > best.id.length)) {
        best = layer;
      }
    }
    return best;
  };

  interface IEndpointResolution {
    readonly region: environmentSight.IRegion | null;
    readonly excludeIds: readonly string[];
  }
  const endpointCache = new Map<string, IEndpointResolution>();
  const resolveEndpoint = (
    path: readonly [string, ...string[]],
  ): IEndpointResolution => {
    const key: string = JSON.stringify(path);
    const cached = endpointCache.get(key);
    if (cached !== undefined) return cached;

    let result: IEndpointResolution;
    const exact = placementByPath.get(key);
    if (exact) {
      const bounds: IAutoMovieWorldBounds = exact.bounds ?? {
        min: exact.frame.position,
        max: exact.frame.position,
      };
      result = {
        region: { center: boundsMidpoint(bounds), bounds },
        excludeIds: [exact.id],
      };
    } else {
      const space = spaceByPath.get(key);
      if (space) {
        const spaceBounds = spaceBoundsById.get(space.id);
        const anchor = anchorByPath.get(key);
        const bounds: IAutoMovieWorldBounds | undefined =
          spaceBounds ??
          (anchor ? { min: anchor.frame.position, max: anchor.frame.position } : undefined);
        result = bounds
          ? {
              region: {
                spaceId: space.id,
                center: boundsMidpoint(bounds),
                bounds,
              },
              excludeIds: [],
            }
          : { region: null, excludeIds: [] };
      } else {
        const children: Placement[] = [];
        for (const p of state.layout.placements) {
          if (p.path.length <= path.length) continue;
          let prefixMatch: boolean = true;
          for (let i: number = 0; i < path.length; ++i) {
            if (p.path[i] !== path[i]) {
              prefixMatch = false;
              break;
            }
          }
          if (prefixMatch) children.push(p);
        }
        if (children.length > 0) {
          let union: IAutoMovieWorldBounds | undefined;
          const excludeIds: string[] = [];
          for (const child of children) {
            excludeIds.push(child.id);
            const b: IAutoMovieWorldBounds = child.bounds ?? {
              min: child.frame.position,
              max: child.frame.position,
            };
            union = union ? unionWorldBounds(union, b) : b;
          }
          result = {
            region: { center: boundsMidpoint(union!), bounds: union! },
            excludeIds,
          };
        } else {
          const anchor = anchorByPath.get(key);
          if (anchor) {
            const pos = anchor.frame.position;
            result = {
              region: { center: pos, bounds: { min: pos, max: pos } },
              excludeIds: [],
            };
          } else {
            result = { region: null, excludeIds: [] };
          }
        }
      }
    }
    endpointCache.set(key, result);
    return result;
  };

  interface IExactObstacleRow {
    readonly entryId: string;
    readonly obstacle: environmentSight.IObstacle;
  }
  interface IUnsupportedObstacleRow {
    readonly entryId: string;
    readonly bounds: IAutoMovieWorldBounds;
  }
  const exactObstacles: IExactObstacleRow[] = [];
  const unsupportedShapes: IUnsupportedObstacleRow[] = [];
  for (const shape of state.collisions) {
    if (shape.geometry.kind === "ground") continue;
    if (shape.partId !== null && transparentParts.has(`${shape.entryId}\0${shape.partId}`)) {
      continue;
    }
    const obstacleId: string =
      placementById.get(shape.entryId)?.path.join("/") ?? shape.entryId;
    if (shape.geometry.kind === "box") {
      exactObstacles.push({
        entryId: shape.entryId,
        obstacle: {
          id: obstacleId,
          bounds: shape.bounds,
          kind: "box",
          frame: shape.frame,
          halfExtents: shape.geometry.halfExtents,
        },
      });
    } else if (shape.geometry.kind === "sphere") {
      exactObstacles.push({
        entryId: shape.entryId,
        obstacle: {
          id: obstacleId,
          bounds: shape.bounds,
          kind: "sphere",
          frame: shape.frame,
          radius: shape.geometry.radius,
        },
      });
    } else {
      // Capsule/hull AABBs over-approximate the true shape; retain only for conservative uncertainty.
      unsupportedShapes.push({ entryId: shape.entryId, bounds: shape.bounds });
    }
  }

  const evaluated: environmentSight.IAnswer[] = [];
  for (const { demand, segments, activeState } of queued) {
    const fromEnd = resolveEndpoint(demand.from);
    const toEnd = resolveEndpoint(demand.to);
    const fromLayer = layerOwnerForSpace(fromEnd.region?.spaceId);
    const toLayer = layerOwnerForSpace(toEnd.region?.spaceId);
    // Select one single owning building layer when endpoints do not span two distinct buildings.
    const selectedLayer: IAutoMovieSpaceLayer | undefined =
      fromLayer !== undefined && toLayer !== undefined
        ? fromLayer === toLayer
          ? fromLayer
          : undefined
        : fromLayer ?? toLayer;
    const resolveRegion = (
      path: readonly [string, ...string[]],
    ): environmentSight.IRegion | null => {
      const reg = resolveEndpoint(path).region;
      if (
        reg &&
        selectedLayer &&
        reg.spaceId &&
        reg.spaceId.startsWith(`${selectedLayer.id}/`)
      ) {
        return {
          ...reg,
          spaceId: reg.spaceId.slice(selectedLayer.id.length + 1),
        };
      }
      return reg;
    };

    const excluded = new Set<string>([...fromEnd.excludeIds, ...toEnd.excludeIds]);
    const obstacles: environmentSight.IObstacle[] = [];
    for (const row of exactObstacles) {
      if (excluded.has(row.entryId)) continue;
      obstacles.push(row.obstacle);
    }
    const [answer] = environmentSight({
      demands: [demand],
      ...(selectedLayer
        ? {
            layer: selectedLayer,
            openingStates: getOpeningStates(selectedLayer),
          }
        : {}),
      resolveRegion,
      obstacles,
      activeState,
    });
    if (!answer || answer.skipped) continue;

    let verdict: environmentSight.Verdict = answer.verdict;
    let bounds: { readonly min: number; readonly max: number } = answer.bounds;
    let proven: boolean = answer.proven;
    if (fromEnd.region && toEnd.region && unsupportedShapes.length > 0) {
      const queryBounds: IAutoMovieWorldBounds = expandSightBounds(
        toEnd.region.bounds,
        fromEnd.region.center,
      );
      let overlapsUnsupported: boolean = false;
      for (const u of unsupportedShapes) {
        if (excluded.has(u.entryId)) continue;
        if (worldBoundsOverlap(u.bounds, queryBounds)) {
          overlapsUnsupported = true;
          break;
        }
      }
      if (overlapsUnsupported) {
        bounds = { min: 0, max: answer.bounds.max };
        proven = bounds.min === bounds.max;
        if (demand.bound === "at-least") {
          verdict = bounds.max < demand.share ? "broken" : "undecided";
        } else {
          verdict = bounds.max <= demand.share ? "met" : "undecided";
        }
      }
    }
    const finalAnswer: environmentSight.IAnswer =
      verdict === answer.verdict && bounds === answer.bounds && proven === answer.proven
        ? answer
        : { ...answer, verdict, bounds, proven };
    evaluated.push(finalAnswer);
    if (verdict === "met") continue;

    const blockerText: string = finalAnswer.primaryBlocker
      ? ` Primary blocker: "${finalAnswer.primaryBlocker}".`
      : "";
    errors.push(
      familyFinding(
        "environment.sight",
        "placement",
        segments,
        [finalAnswer.share, bounds.min, bounds.max],
        `Sight demand "${finalAnswer.id}" is ${verdict} (share ${finalAnswer.share.toFixed(4)}, bounds [${bounds.min.toFixed(4)}, ${bounds.max.toFixed(4)}], required ${demand.bound} ${demand.share}).${blockerText}`,
        "Adjust occluders, openings, or the sight demand so visibility satisfies the declared bound.",
      ),
    );
  }
  return evaluated;
}

function boundsMidpoint(b: IAutoMovieWorldBounds): IAutoMovieVector3 {
  return {
    x: (b.min.x + b.max.x) / 2,
    y: (b.min.y + b.max.y) / 2,
    z: (b.min.z + b.max.z) / 2,
  };
}

function unionWorldBounds(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(a.min.x, b.min.x),
      y: Math.min(a.min.y, b.min.y),
      z: Math.min(a.min.z, b.min.z),
    },
    max: {
      x: Math.max(a.max.x, b.max.x),
      y: Math.max(a.max.y, b.max.y),
      z: Math.max(a.max.z, b.max.z),
    },
  };
}

function expandSightBounds(
  b: IAutoMovieWorldBounds,
  p: IAutoMovieVector3,
): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(b.min.x, p.x),
      y: Math.min(b.min.y, p.y),
      z: Math.min(b.min.z, p.z),
    },
    max: {
      x: Math.max(b.max.x, p.x),
      y: Math.max(b.max.y, p.y),
      z: Math.max(b.max.z, p.z),
    },
  };
}

function worldBoundsOverlap(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): boolean {
  const eps: number = 1e-6;
  return (
    a.min.x < b.max.x - eps &&
    a.max.x > b.min.x + eps &&
    a.min.y < b.max.y - eps &&
    a.max.y > b.min.y + eps &&
    a.min.z < b.max.z - eps &&
    a.max.z > b.min.z + eps
  );
}
