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
  const displays: Map<
    IAutoMovieCompiledEnvironment,
    ICached<ReturnType<IStages["display"]>>
  > = new Map();
  const instanceSets: Map<
    IAutoMovieCompiledEnvironment,
    ICached<ReturnType<IStages["instances"]>>
  > = new Map();
  const facesByEnvironment: Map<
    IAutoMovieCompiledEnvironment,
    Map<
      string,
      ICached<ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined>
    >
  > = new Map();
  const occurrenceIndices: WeakMap<
    IAutoMovieCompiledEnvironment,
    ReturnType<typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex>
  > = new WeakMap();
  const collectors: IAutoMovieCompilerDependency[][] = [];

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
      }
      record(known.dependency);
      return known.value;
    },
    display: (environment): ReturnType<IStages["display"]> => {
      let known = displays.get(environment);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.display(environment),
        );
        displays.set(environment, known);
      }
      record(known.dependency);
      return known.value;
    },
    instances: (environment): ReturnType<IStages["instances"]> => {
      let known = instanceSets.get(environment);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.instances(environment),
        );
        instanceSets.set(environment, known);
      }
      record(known.dependency);
      return known.value;
    },
    roomFaces: (environment, spaceId) => {
      if (typeof request.environment.roomFaces !== "function") return undefined;
      let bySpace = facesByEnvironment.get(environment);
      if (bySpace === undefined) {
        bySpace = new Map();
        facesByEnvironment.set(environment, bySpace);
      }
      let known = bySpace.get(spaceId);
      if (known === undefined) {
        known = traceRequest(request, () =>
          request.environment.roomFaces({ environment, spaceId }),
        );
        bySpace.set(spaceId, known);
      }
      record(known.dependency);
      return known.value;
    },
    occurrenceIndex: (environment) => {
      let known = occurrenceIndices.get(environment);
      if (known === undefined) {
        known = AutoMovieGeometryEnvironment.prepareOccurrenceIndex(
          environment.placements,
        );
        occurrenceIndices.set(environment, known);
      }
      return known;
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
