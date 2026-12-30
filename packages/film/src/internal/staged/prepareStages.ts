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
import type { IStages } from "./IStages";
import { prepareBodyPlayers } from "./prepareBodyPlayers";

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
 */
export function prepareStages(
  request: Pick<IAutoMovieCompilerRequest, "environment" | "trace">,
): IStages {
  const motions: Map<IAutoMovieStagedMotion, IStages.IMotion> = new Map();
  const environments: Map<
    string,
    ICached<ReturnType<IStages["environment"]>>
  > = new Map();
  interface IProjection {
    display?: ICached<ReturnType<IStages["display"]>>;
    instances?: ICached<ReturnType<IStages["instances"]>>;
    faces?: Map<string, ICached<ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]>>>;
    sights?: ICached<ReturnType<IAutoMovieCompilerEnvironment["sights"]>>;
    index?: ReturnType<typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex>;
  }
  interface IPose {
    readonly base: string | IAutoMovieCompiledEnvironment;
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

  function consume<Value>(cached: ICached<Value>): Value {
    record(cached.dependency);
    return cached.value;
  }
  function record(dependency: IAutoMovieCompilerDependency): void {
    for (const bucket of collectors) bucket.push(dependency);
  }

  return {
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
        const environment = known.value.value;
        if (environment && !declared.has(environment)) {
          declared.set(environment, recent.get(environment) ?? {});
          recent.delete(environment);
        }
      }
      return consume(known);
    },
    display: (environment) => consume(
      projection(environment).display ??= traceRequest(request, () =>
        request.environment.display(environment)),
    ),
    instances: (environment) => consume(
      projection(environment).instances ??= traceRequest(request, () =>
        request.environment.instances(environment)),
    ),
    roomFaces: (environment, spaceId) => {
      if (typeof request.environment?.roomFaces !== "function") return undefined;
      const faces = projection(environment).faces ??= new Map();
      let known = faces.get(spaceId);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.roomFaces({ environment, spaceId }));
        faces.set(spaceId, known);
      }
      return consume(known);
    },
    pose: (input) => {
      if (typeof request.environment?.pose !== "function") return undefined;
      const env = input.environment;
      const base = typeof env === "string" ? JSON.stringify(env)
        : "key" in env ? env : JSON.stringify(eachOwner(env));
      // Numeric positions in a pose have a fixed schema. Encode their exact
      // values before JSON can collapse negative zero into positive zero.
      const state = JSON.stringify([input.at ?? 0, input.states ?? [], input.released ?? []],
        (_, value: unknown) => typeof value === "number"
          ? Object.is(value, -0) ? "-0" : String(value)
          : value);
      const index = poses.findIndex((row) => row.base === base && row.state === state);
      const row: IPose = index < 0
        ? { base, state, result: traceRequest(request, () => request.environment.pose(input)) }
        : poses.splice(index, 1)[0]!;
      poses.push(row);
      if (poses.length > neighbourhood) poses.shift();
      return consume(row.result);
    },
    sights: (environment) => {
      if (typeof request.environment?.sights !== "function") return undefined;
      return consume(projection(environment).sights ??= traceRequest(request, () =>
        request.environment.sights(environment)));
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
