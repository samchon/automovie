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
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieJointClearance,
  IAutoMoviePassageObstacle,
  IAutoMovieResult,
  IAutoMovieGeometryError,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";

import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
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
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentAttempt } from "./environmentAttempt";
import { environmentFaults } from "./environmentFaults";
import { environmentFinding } from "./environmentFinding";
import { environmentGround } from "./environmentGround";
import { environmentInput } from "./environmentInput";
import { environmentKey } from "./environmentKey";
import { environmentLayout } from "./environmentLayout";
import { environmentLooks } from "./environmentLooks";
import { environmentReader } from "./environmentReader";
import { environmentReport } from "./environmentReport";
import { environmentScene } from "./environmentScene";
import { environmentShape } from "./environmentShape";
import { environmentStates } from "./environmentStates";
import { firstBlock } from "./firstBlock";
import { groundShape } from "./groundShape";
import { jointClearances } from "./jointClearances";
import { layGround } from "./layGround";
import { mechanismMoves } from "./mechanismMoves";
import { roomFaces } from "./roomFaces";
import { roomViews } from "./roomViews";
import { sameImage } from "./sameImage";
import { terrainDrawing } from "./terrainDrawing";
import { walkableRegions } from "./walkableRegions";

export function installEnvironment(
  registry: IAutoMovieCompilerRegistry,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerEnvironment {
  type Key = IAutoMovieCompilerEnvironment.IKey;
  type Told = IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">;
  type Result<T> = IAutoMovieResult<T, Told, T | null>;
  /** A layout as the session keeps it, which every compiled snapshot of an equal place reads. */
  interface IPlace {
    readonly state: IEnvironmentState;
    readonly within: ReturnType<typeof collisionIndex<IEnvironmentState["collisions"][number]>>;
  }
  interface IRetained extends IPlace {
    readonly instances: readonly IAutoMovieCompilerEnvironment.IInstances[];
    readonly placements: IAutoMovieCompiledEnvironment["placements"];
  }
  /** An input of a layout behind the digest of its key, so that no record holds the models. */
  interface IAsked {
    readonly input: IEnvironmentInput;
    readonly key: string;
  }
  const retainedSlot: symbol = Symbol("environment.snapshot");
  const layout = registry.register<IAsked, IEnvironmentState, AutoMovieEnvironmentFindingKind,
    IEnvironmentState | null>({
    name: "environment.layout",
    key: ({ key }) => key,
    // Its readers see the kept one itself, so none of them may write into it.
    frozen: true,
    execute(context, { input: { input } }) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] =
        finiteInputs("environment.layout", input.source);
      // What holds a number that is none is left out: an entry, a coupling, a set of lights or the frame of the site.
      const lost = (field: string): Set<number> =>
        new Set(errors.flatMap(({ segments }) => segments[0] === field ? [Number(segments[1])] : []));
      const broken: ReadonlySet<number> = lost("entries");
      const dark: ReadonlySet<number> = lost("lightSets");
      const loose: ReadonlySet<number> = lost("couplings");
      const { couplings, frame, lightSets, ...rest } = input.source;
      const source: IEnvironmentInput["source"] = { ...rest,
        ...(couplings ? { couplings: couplings.filter((_, i) => !loose.has(i)) } : {}),
        ...(frame && !lost("frame").size ? { frame } : {}),
        ...(lightSets ? { lightSets: lightSets.filter((_, i) => !dark.has(i)) } : {}) };
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.layout", fault)); };
      const warnings = environmentLooks(input.source);
      const heard = warnings.length ? { warnings } : {};
      try {
        const value: IEnvironmentState = environmentLayout({ ...input, source },
          (content: unknown): string => context.digest(content), tell, broken);
        return errors.length ? { success: false, value, errors, ...heard } : { success: true, value, ...heard };
      } catch (error) {
        environmentFaults(error, []).forEach(tell);
        return { success: false, value: null, errors, ...heard };
      }
    },
  });
  const place = registry.register<IAsked, IPlace, AutoMovieEnvironmentFindingKind, IPlace | null>({
    name: "environment.place",
    key: ({ key }) => key,
    opaque: true,
    equals: (before, after) => before.state === after.state,
    execute(context, key) {
      const laid = layout(context, key);
      if (laid.value === null) return unanswered(laid);
      const value: IPlace = { state: laid.value, within: collisionIndex(laid.value.collisions) };
      return laid.success ? { ...laid, value } : { ...laid, value };
    },
  });
  const navigation = registry.register<Pick<IEnvironmentState, "patches" | "portals"> &
    { spaceId: string; agent: IAutoMovieEnvironmentWalkable.IAgent }, IAutoMovieEnvironmentWalkable,
    AutoMovieEnvironmentFindingKind, IAutoMovieEnvironmentWalkable | null>(
    {
      name: "environment.walkable",
      execute(_, { input }) {
        return environmentAttempt("environment.walkable", (tell) =>
          walkableRegions(input, input.spaceId, input.agent, tell),
        );
      },
    },
  );
  const report = registry.register<Parameters<typeof environmentReport>[0], IAutoMovieSetPieceSupport[],
    AutoMovieEnvironmentFindingKind, IAutoMovieSetPieceSupport[] | null>(
    {
      name: "environment.supportReport",
      execute(_, { input }) {
        return environmentAttempt("environment.supportReport", (tell) =>
          environmentReport(input, tell),
        );
      },
    },
  );
  const sweeps = registry.register<IEnvironmentState.ISweeps, IAutoMovieJointClearance[],
    AutoMovieEnvironmentFindingKind, IAutoMovieJointClearance[] | null>(
    {
      name: "environment.clearances",
      execute(_, { input }) {
        return environmentAttempt("environment.clearances", () =>
          jointClearances(input),
        );
      },
    },
  );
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
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] =
        finiteInputs("environment.passage", input);
      // A solid that holds a number that is none is left out. A way or a need that does has no answer.
      const broken: number[] = errors.flatMap(({ segments }) => segments[0] === "obstacles" ? [Number(segments[1])] : []);
      if (broken.length < errors.length)
        return { success: false, value: null, errors };
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.passage", fault)); };
      const value = context.service("environment.passage", (
        asked: IAutoMovieCompilerEnvironment.IPassage,
      ) =>
        firstBlock(asked, tell, new Set(broken)), input);
      return errors.length ? { success: false, value, errors } : { success: true, value };
    },
  });
  const touch = registry.register<IAutoMovieCompilerEnvironment.ITravel, IAutoMovieCompilerEnvironment.ITouch | null,
    AutoMovieEnvironmentFindingKind, IAutoMovieCompilerEnvironment.ITouch | null>({
    name: "environment.touch",
    execute(context, { input }) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] =
        finiteInputs("environment.touch", input);
      // A thing that holds a number that is none is left out. A body that does has no answer.
      const broken: number[] = errors.flatMap(({ segments }) => segments[0] === "others" ? [Number(segments[1])] : []);
      if (broken.length < errors.length)
        return { success: false, value: null, errors };
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.touch", fault)); };
      const value = context.service("environment.touch", (
        asked: IAutoMovieCompilerEnvironment.ITravel,
      ) =>
        firstTouch(asked, tell, new Set(broken)), input);
      return errors.length ? { success: false, value, errors } : { success: true, value };
    },
  });
  // A refused plan is a value here, since its error names a placement and no authored line.
  const way = registry.register<IAutoMovieRoutePlan.IProps, ReturnType<typeof askRoute>,
    AutoMovieEnvironmentFindingKind, ReturnType<typeof askRoute> | null>(
    {
      name: "environment.route",
      execute(context, { input }) {
        const { scene: _, ...asked } = input;
        const errors = finiteInputs("environment.route", asked);
        if (errors.length) return { success: false, value: null, errors };
        return environmentAttempt("environment.route", () =>
          context.service("environment.route", askRoute, input),
        );
      },
    },
  );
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
      instances: (key) => ask(key, ({ instances }) => environmentAttempt("environment.instances", () =>
        instances.map(({ prototypes, ...set }) =>
          ({ ...copyPlainContent(set), prototypes: prototypes.map((
            { id, model },
          ) => ({ id, model })) })))),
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
        _,
        tell,
      ) => {
        layer(state, point.spaceId);
        return environmentGround(state.patches, new Set([point.spaceId]))(point, tell);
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
      roomViews: ({ environment, spaceId, ...limits }) => read(environment, (state, _, tell) => {
        layer(state, spaceId);
        return roomViews(state, spaceId, limits, tell);
      }),
      walkable: ({ environment, spaceId, agent }) => ask(environment, (
        { state },
      ): Result<IAutoMovieEnvironmentWalkable> => {
        const selected = environmentAttempt("environment.walkable", () => {
          layer(state, spaceId);
          return { spaceId, agent, patches: state.patches.filter((p) => p.support.spaceId === spaceId),
            portals: state.portals.filter((p) => p.spaceId === spaceId) };
        });
        const input = selected.value;
        if (input === null) return unanswered(selected);
        return request.run({}, (context) => navigation(context, { input }));
      }),
      routeGraph: (key) => read(key, (state) => ({ portals: state.portals, links: state.links })),
      route({ environment, at = 0, states = [], ...asked }) {
        const result = resolve(environment);
        if (result.value === null) return unanswered(result);
        const { state, placements } = result.value;
        const broken = finiteInputs("environment.route", { at, states });
        if (broken.length)
          return { success: false, value: null, errors: broken };
        const errors: Told[] = result.success ? [] : [...result.errors];
        const selected: Result<ReturnType<typeof mechanismMoves>> = environmentAttempt("environment.route", (tell) => {
          const held = environmentStates([...placements, ...state.mechanism.ways], states, at);
          return mechanismMoves(state.mechanism, [...held].map(([{ path }, joints]) => ({ path, state: joints })), tell);
        });
        if (!selected.success) errors.push(...selected.errors);
        const moved = new Map<string, readonly IAutoMovieEnvironmentCollisionShape[]>();
        // A mechanism whose state cannot be read stands as it is declared.
        for (const { path, state: joints, frame } of selected.value ?? []) {
          const placement = placements.find((one) => one.path.length === path.length && one.path.every((name, i) => name === path[i]))!;
          const shapes = stand({ ...placement, ...(frame && { frame }) }, joints, state.grounds.filter(({ entryId }) => entryId === placement.id));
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

    /** Compile within one request, so that the store gives up no model before the layout has read it. */
    function compile(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IAutoMovieCompiledEnvironment> {
      const compiled: { answer?: Result<IAutoMovieCompiledEnvironment> } = {};
      const asked = request.run<null, AutoMovieEnvironmentFindingKind>({}, () => {
        compiled.answer = assemble(key);
        return { success: true, value: null };
      });
      return compiled.answer ?? unanswered(asked);
    }

    function assemble(
      key: string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    ): Result<IAutoMovieCompiledEnvironment> {
      const local = typeof key === "object" && "type" in key ? key : undefined;
      const bound = local ? request.with(local) : request;
      const selection: IAutoMovieCompilerSelection<"environment"> = typeof key === "string"
        ? { target: "environment", id: key }
        : "target" in key
          ? key
          : { target: "environment", id: key.id };
      const data = environmentInput(bound, selection);
      if (data.value === null)
        return { success: false, value: null, errors: data.success ? [] : data.errors };
      const input = data.value;
      const result = bound.run({ selection }, (context) =>
        place(context, { input: { input, key: context.digest(environmentKey(input)) } }),
      );
      const errors = [
        ...data.success ? [] : data.errors,
        ...result.success ? [] : result.errors,
      ];
      if (result.value === null) return { success: false, value: null, errors };
      const { state } = result.value;
      // The kept layout holds copies of the publications. Put the compiler's own ones, which
      // can be asked for more, into the rows that are handed out.
      const models: IPathTree<string, IAutoMovieModelPublication> = {
        next: new Map(),
      };
      for (const { publication } of pathValues(input.models))
        pathNode(models, handleOf(publication)).value = publication;
      const snapshot: IAutoMovieCompiledEnvironment = {
        id: state.layout.id,
        scope: copyPlainContent(state.layout.scope),
        spaces: copyPlainContent(state.layout.spaces),
        key: state.layout.key,
        placements: state.layout.placements.map((placement) => {
          const { model, ...rest } = placement;
          return {
            ...copyPlainContent(rest),
            model: model
              ? pathValue(models, handleOf(model))!
              : null,
          };
        }),
      };
      const instances = state.instances.map(({ prototypes, ...set }) => ({ ...set, prototypes: prototypes.map((
        { id, model },
      ) =>
        ({ id, model: pathValue(models, handleOf(model))! })) }));
      Object.defineProperty(snapshot, retainedSlot, {
        value: {
          ...result.value,
          instances,
          placements: snapshot.placements,
        } satisfies IRetained,
        enumerable: false,
        configurable: false,
        writable: false,
      });
      const heard = result.warnings && { warnings: result.warnings };
      return errors.length
        ? { success: false, value: snapshot, errors, ...heard }
        : { success: true, value: snapshot, ...heard };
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
      const reader = request.model.prepare(model, {
        tables: ["solids", "pose"],
        sites: [],
      });
      if (reader.value === null)
        return dependent(reader.success ? [] : reader.errors);
      const { surfaces, substances, material } = model.model;
      const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
      // Every part is asked at one state, so what is wrong with the state comes with each.
      const errors: Map<string, IAutoMovieCompilerFinding> = new Map();
      for (const part of Object.keys(rest.value)) {
        const read = reader.value.read({
          type: "solids",
          state,
          parts: [part],
        });
        if (!read.success)
          for (const error of read.errors)
          errors.set(JSON.stringify([error.segments, error.reason]), error);
        for (const [index, shape] of read.value?.solids.entries() ?? [])
          shapes.push(environmentShape(id, part, index, frame, shape, anchoredParts.includes(part), surfaces[part] ?? material, substances));
      }
      const solids: Result<readonly IAutoMovieEnvironmentCollisionShape[]> = errors.size
        ? { ...dependent([...errors.values()]), value: shapes }
        : { success: true, value: shapes };
      if (!grounds.length) return solids;
      // What is wrong with the state stands with the solids already.
      const sites = reader.value.read({ type: "pose", state }).value?.affordances ?? [];
      return beside<readonly IAutoMovieEnvironmentCollisionShape[], Told>(solids, request.run({}, (context) => {
        const laid = environmentAttempt("environment.route", () => grounds.flatMap((ground) => {
          const patch = layGround(ground, frame, sites);
          return patch ? [groundShape(patch, (content) => context.digest(content))] : [];
        }));
        return { ...laid, value: [...shapes, ...(laid.value ?? [])] };
      }));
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
      const snapshot: Result<IAutoMovieCompiledEnvironment> = typeof key === "object" && "key" in key
        ? { success: true, value: key }
        : compile(key);
      if (snapshot.value === null) return unanswered(snapshot);
      const entry: IRetained | undefined = Object.hasOwn(
        snapshot.value,
        retainedSlot,
      )
        ? (Reflect.get(snapshot.value, retainedSlot) as IRetained)
        : undefined;
      if (entry && snapshot.value.key === entry.state.layout.key)
        return beside<IRetained, Told>(snapshot, { success: true, value: entry });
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
function handleOf({ key, model }: IAutoMovieModelPublication): readonly string[] {
  return [key, model.id, model.name];
}
