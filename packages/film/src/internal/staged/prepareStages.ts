import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRequest,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionNaming,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import { eachOwner } from "../binding/eachOwner";
import { traceRequest } from "../binding/traceRequest";
import type { IScenePopulations } from "../populations/IScenePopulations";
import { compileScenePopulations } from "../populations/compileScenePopulations";
import { preparePopulationModels } from "../populations/preparePopulationModels";
import type { IStages } from "./IStages";
import { prepareBodyPlayers } from "./prepareBodyPlayers";
import { prepareEnvironmentTimelines } from "./prepareEnvironmentTimelines";
import { prepareReplacementLookup } from "./prepareReplacementLookup";

interface ICached<Value> {
  readonly value: Value;
  readonly dependency: IAutoMovieCompilerDependency;
}

/**
 * Keep each motion and each environment that some shots of one request have in
 * common, so that a cut within a scene prepares neither again.
 *
 * `compileScenes` gives the cuts of a scene one compiled motion, so the motion
 * itself is its key. An environment is known by its place in the declarations.
 * Each cached compiler environment query retains its traced
 * `IAutoMovieCompilerDependency` so warm hits still report full provenance to
 * enclosing `captureDependencies` scopes without re-running Compiler queries.
 * The crowds of a scene are kept with the environment that they stand in, so a
 * scene without crowds asks for no model and a dropped environment drops them.
 *
 * @param measure Kept measures of the models that crowds show. Without it each
 *   model is measured once here.
 */
export function prepareStages(
  request: Pick<IAutoMovieCompilerRequest, "environment" | "trace" | "debit"> &
    Partial<Pick<IAutoMovieCompilerRequest, "model">>,
  measure?: preparePopulationModels.Measure,
  checkRevision?: IStages["checkRevision"],
): IStages {
  const motions: Map<IAutoMovieStagedMotion, IStages.IMotion> = new Map();
  const environments: Map<
    string,
    ICached<ReturnType<IStages["environment"]>>
  > = new Map();
  const declarations = new Map<string, ICached<ReturnType<IStages["declaration"]>>>();
  const timeline: IStages["timeline"] = prepareEnvironmentTimelines(request);
  const replacements = new WeakMap<
    Parameters<typeof prepareReplacementLookup>[0],
    Map<Parameters<typeof prepareReplacementLookup>[1], ReturnType<typeof prepareReplacementLookup>>
  >();
  interface IProjection {
    readers?: Map<string, ICached<IStages.PoseReader>>;
    prepared?: IAutoMovieCompilerDependency;
    releases?: Map<string, ICached<ReturnType<IAutoMovieCompilerEnvironment["pose"]>>>;
    display?: ICached<ReturnType<IStages["display"]>>;
    instances?: ICached<ReturnType<IStages["instances"]>>;
    faces?: Map<string, ICached<ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]>>>;
    sights?: ICached<ReturnType<IAutoMovieCompilerEnvironment["sights"]>>;
    index?: ReturnType<typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex>;
    /** Crowds by the owners of their scene. */
    populations?: Map<string, ICached<IScenePopulations>>;
  }
  const placeless = new Map<string, ICached<IScenePopulations>>();
  const modelOf = preparePopulationModels(request, measure);
  interface IPose {
    readonly base: string | IAutoMovieCompiledEnvironment;
    readonly reader?: IStages.PoseReader;
    readonly state: string;
    readonly result: ICached<ReturnType<IAutoMovieCompilerEnvironment["pose"]>>;
  }
  // Keep declared sets for this plan. For moving sets retain a seek and its
  // two neighbours, so scanning a film never pins one publication per frame.
  const neighbourhood: number = 3;
  const declared = new Map<IAutoMovieCompiledEnvironment, IProjection>();
  const recent = new Map<IAutoMovieCompiledEnvironment, IProjection>();
  const poses: IPose[] = [];
  const collectors: IAutoMovieCompilerDependency[][] = [];

  function projection(environment: IAutoMovieCompiledEnvironment): IProjection {
    const fixed = declared.get(environment);
    if (fixed) return fixed;
    const row = recent.get(environment) ?? {};
    recent.delete(environment);
    recent.set(environment, row);
    if (recent.size > neighbourhood) recent.delete(recent.keys().next().value!);
    return row;
  }

  function retain(environment: IAutoMovieCompiledEnvironment | null): void {
    if (environment && !declared.has(environment)) {
      declared.set(environment, recent.get(environment) ?? {});
      recent.delete(environment);
    }
  }

  function consume<Value>(cached: ICached<Value>): Value {
    record(cached.dependency);
    return cached.value;
  }
  function record(dependency: IAutoMovieCompilerDependency): void {
    if (collectors.length) request.debit?.("dependencies", collectors.length);
    for (const bucket of collectors) bucket.push(dependency);
  }

  function project<Value>(held: IProjection, read: () => Value): ICached<Value> {
    return held.prepared ? { value: read(), dependency: held.prepared } : traceRequest(request, read);
  }

  function pose(
    input: IAutoMovieCompilerEnvironment.IPose,
    prepared?: ICached<IStages.PoseReader>,
  ): ReturnType<IAutoMovieCompilerEnvironment["pose"]> {
    const env = input.environment;
    const base = typeof env === "string" ? JSON.stringify(env)
      : "key" in env ? env : JSON.stringify(eachOwner(env));
    // Numeric positions in a pose have a fixed schema. Encode their exact
    // values before JSON can collapse negative zero into positive zero.
    const state = JSON.stringify([input.at ?? 0, input.states ?? [], input.released ?? []],
      (_, value: unknown) => typeof value === "number"
        ? Object.is(value, -0) ? "-0" : String(value)
        : value);
    // Discrete pickups belong to declared cuts. Joint samples use the bounded seek window.
    if (!prepared && typeof base !== "string" && input.released?.length && !input.states?.length &&
        input.at === undefined && declared.has(base)) {
      const held: IProjection = projection(base);
      held.releases ??= new Map();
      let known = held.releases.get(state);
      if (!known) {
        known = traceRequest(request, () => request.environment.pose(input));
        held.releases.set(state, known);
        retain(known.value.value);
      }
      return consume(known);
    }
    const index = poses.findIndex((row) =>
      row.base === base && row.state === state && row.reader === prepared?.value);
    const row: IPose = index < 0
      ? {
          base, state, ...(prepared && { reader: prepared.value }),
          result: prepared
            ? { value: prepared.value(input), dependency: prepared.dependency }
            : traceRequest(request, () => request.environment.pose(input)),
        }
      : poses.splice(index, 1)[0]!;
    poses.push(row);
    if (poses.length > neighbourhood) poses.shift();
    const result = consume(row.result);
    if (prepared && result.value) projection(result.value).prepared = prepared.dependency;
    return result;
  }

  return {
    ...(checkRevision && { checkRevision }),
    replacements: (placements, space) => {
      let bySpace = replacements.get(placements);
      if (!bySpace) replacements.set(placements, bySpace = new Map());
      let lookup = bySpace.get(space);
      if (!lookup) bySpace.set(space, lookup = prepareReplacementLookup(placements, space));
      return lookup;
    },
    motion: (compiled): IStages.IMotion => {
      let known: IStages.IMotion | undefined = motions.get(compiled);
      if (!known) {
        // A shot can name and show links that the solve did without, because they only follow.
        const motion: IAutoMovieStagedMotion =
          AutoMovieKinematicsMotionPlaying.whole({ motion: compiled });
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
        known = {
          whole: motion,
          names: AutoMovieKinematicsMotionNaming.index({ motion }),
          player,
          playerFor: prepareBodyPlayers(motion, player.value),
        };
        motions.set(compiled, known);
      }
      return known;
    },
    environment: (selection): ReturnType<IStages["environment"]> => {
      const key: string = JSON.stringify(eachOwner(selection));
      let known = environments.get(key);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.compile(selection),
        );
        environments.set(key, known);
        retain(known.value.value);
      }
      return consume(known);
    },
    declaration: (selection, read) => {
      const key: string = JSON.stringify(eachOwner(selection));
      let known = declarations.get(key);
      if (!known) {
        known = traceRequest(request, read);
        declarations.set(key, known);
      }
      return consume(known);
    },
    timeline: (declaration, root, states, visit) =>
      timeline(declaration, root, states, (layout) => {
        record(layout.dependency);
        retain(layout.result.value);
        visit(layout);
      }),
    display: (environment) => {
      const held = projection(environment);
      return consume(held.display ??= project(held, () => request.environment.display(environment)));
    },
    instances: (environment) => {
      const held = projection(environment);
      return consume(held.instances ??= project(held, () => request.environment.instances(environment)));
    },
    populations: (input) => {
      const { scene, environment } = input;
      const known = environment === null
        ? placeless
        : projection(environment.compiled).populations ??= new Map();
      const key: string = JSON.stringify(eachOwner(scene));
      let crowds = known.get(key);
      if (!crowds) {
        crowds = traceRequest(request, () =>
          compileScenePopulations(request, modelOf, input));
        known.set(key, crowds);
      }
      return consume(crowds);
    },
    roomFaces: (environment, spaceId) => {
      if (typeof request.environment?.roomFaces !== "function") return undefined;
      const held = projection(environment);
      held.faces ??= new Map();
      let known = held.faces.get(spaceId);
      if (!known) {
        known = project(held, () =>
          request.environment.roomFaces({ environment, spaceId }));
        held.faces.set(spaceId, known);
      }
      return consume(known);
    },
    pose: (input) => typeof request.environment?.pose === "function" ? pose(input) : undefined,
    preparePose: (environment, paths) => {
      if (!request.environment.preparePose) return undefined;
      const held: IProjection = projection(environment);
      held.readers ??= new Map();
      const key = JSON.stringify(paths);
      let prepared = held.readers.get(key);
      if (!prepared) {
        prepared = traceRequest(request, () => request.environment.preparePose!(environment, paths));
        held.readers.set(key, prepared);
      }
      record(prepared.dependency);
      return (input) => pose({ ...input, environment }, prepared);
    },
    sights: (environment) => {
      if (typeof request.environment?.sights !== "function") return undefined;
      const held = projection(environment);
      return consume(held.sights ??= project(held, () => request.environment.sights(environment)));
    },
    occurrenceIndex: (environment) => {
      const held = projection(environment);
      held.index ??= AutoMovieGeometryEnvironment.prepareOccurrenceIndex(environment.placements);
      return held.index;
    },
    captureDependencies<Value>(operation: () => Value): {
      readonly value: Value;
      readonly dependencies: readonly IAutoMovieCompilerDependency[];
    } {
      const bucket: IAutoMovieCompilerDependency[] = [];
      collectors.push(bucket);
      try {
        const value: Value = operation();
        return { value, dependencies: bucket };
      } finally {
        collectors.pop();
      }
    },
  };
}
