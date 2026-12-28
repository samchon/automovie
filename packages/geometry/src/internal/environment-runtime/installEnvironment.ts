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
    execute: readEnvironmentSource,
  });
  const layout = registry.register<IAsked, IEnvironmentState, AutoMovieEnvironmentFindingKind,
    IEnvironmentState | null>({
    name: "environment.layout",
    key: ({ key }) => key,
    // Its readers see the kept one itself, so none of them may write into it.
    frozen: true,
    execute(context, { input: { input } }) {
      const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
      const tell = (fault: EnvironmentFault): void => { errors.push(environmentFinding("environment.layout", fault)); };
      const warnings = environmentLooks(input.source);
      for (const { path, input: child } of input.layouts ?? [])
        for (const warning of environmentLooks(child.source))
          warnings.push({ ...warning, segments: ["space", ...path, "layout", ...warning.segments] });
      const heard = warnings.length ? { warnings } : {};
      try {
        const value: IEnvironmentState = environmentLayout(input,
          (content: unknown): string => context.digest(content), tell);
        return errors.length ? { success: false, value, errors, ...heard } : { success: true, value, ...heard };
      } catch (error) {
        environmentFaults(error, []).forEach(tell);
        return { success: false, value: null, errors, ...heard };
      }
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
      const data = environmentInput(bound, selection, source, resolveSpace, resolvePartUse);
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
