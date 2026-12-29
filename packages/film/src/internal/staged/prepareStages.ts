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
    string,
    ICached<ReturnType<IStages["display"]>>
  > = new Map();
  const displaysByObj: WeakMap<
    IAutoMovieCompiledEnvironment,
    ICached<ReturnType<IStages["display"]>>
  > = new WeakMap();
  const instanceSets: Map<
    string,
    ICached<ReturnType<IStages["instances"]>>
  > = new Map();
  const instanceSetsByObj: WeakMap<
    IAutoMovieCompiledEnvironment,
    ICached<ReturnType<IStages["instances"]>>
  > = new WeakMap();
  const facesByKey: Map<
    string,
    Map<
      string,
      ICached<ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined>
    >
  > = new Map();
  const facesByObj: WeakMap<
    IAutoMovieCompiledEnvironment,
    Map<
      string,
      ICached<ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined>
    >
  > = new WeakMap();
  const posedSnapshots: Map<
    string,
    ICached<ReturnType<IAutoMovieCompilerEnvironment["pose"]>>
  > = new Map();
  const sightsByKey: Map<
    string,
    ICached<ReturnType<IAutoMovieCompilerEnvironment["sights"]>>
  > = new Map();
  const sightsByObj: WeakMap<
    IAutoMovieCompiledEnvironment,
    ICached<ReturnType<IAutoMovieCompilerEnvironment["sights"]>>
  > = new WeakMap();
  const occurrenceIndices: WeakMap<
    IAutoMovieCompiledEnvironment,
    ReturnType<typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex>
  > = new WeakMap();
  const emptyKeyIds: WeakMap<IAutoMovieCompiledEnvironment, number> = new WeakMap();
  let nextEmptyKeyId: number = 1;
  const collectors: IAutoMovieCompilerDependency[][] = [];

  function snapshotKeyOf(
    environment: IAutoMovieCompiledEnvironment,
  ): string | null {
    return typeof environment.key === "string" && environment.key !== ""
      ? `${environment.id}\0${environment.key}`
      : null;
  }

  function poseKeyOf(poseRequest: IAutoMovieCompilerEnvironment.IPose): string {
    const env = poseRequest.environment;
    let baseKey: string;
    if (typeof env === "string") {
      baseKey = `id:${env}`;
    } else if ("key" in env) {
      if (typeof env.key === "string" && env.key !== "") {
        baseKey = `snap:${env.id}\0${env.key}`;
      } else {
        let objId: number | undefined = emptyKeyIds.get(env);
        if (objId === undefined) {
          objId = nextEmptyKeyId++;
          emptyKeyIds.set(env, objId);
        }
        baseKey = `snap-obj:${env.id}\0${objId}`;
      }
    } else {
      baseKey = `sel:${JSON.stringify(eachOwner(env))}`;
    }
    return JSON.stringify([baseKey, poseRequest.at ?? 0, poseRequest.states ?? []]);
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
      }
      record(known.dependency);
      return known.value;
    },
    display: (environment): ReturnType<IStages["display"]> => {
      const snapKey: string | null = snapshotKeyOf(environment);
      let known = snapKey !== null ? displays.get(snapKey) : displaysByObj.get(environment);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.display(environment),
        );
        if (snapKey !== null) displays.set(snapKey, known);
        else displaysByObj.set(environment, known);
      }
      record(known.dependency);
      return known.value;
    },
    instances: (environment): ReturnType<IStages["instances"]> => {
      const snapKey: string | null = snapshotKeyOf(environment);
      let known = snapKey !== null ? instanceSets.get(snapKey) : instanceSetsByObj.get(environment);
      if (!known) {
        known = traceRequest(request, () =>
          request.environment.instances(environment),
        );
        if (snapKey !== null) instanceSets.set(snapKey, known);
        else instanceSetsByObj.set(environment, known);
      }
      record(known.dependency);
      return known.value;
    },
    roomFaces: (environment, spaceId) => {
      if (typeof request.environment?.roomFaces !== "function") return undefined;
      const snapKey: string | null = snapshotKeyOf(environment);
      let bySpace =
        snapKey !== null ? facesByKey.get(snapKey) : facesByObj.get(environment);
      if (bySpace === undefined) {
        bySpace = new Map();
        if (snapKey !== null) facesByKey.set(snapKey, bySpace);
        else facesByObj.set(environment, bySpace);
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
    pose: (poseRequest) => {
      if (typeof request.environment?.pose !== "function") return undefined;
      const key: string = poseKeyOf(poseRequest);
      let known = posedSnapshots.get(key);
      if (known === undefined) {
        known = traceRequest(request, () =>
          request.environment.pose(poseRequest),
        );
        posedSnapshots.set(key, known);
      }
      record(known.dependency);
      return known.value;
    },
    sights: (environment) => {
      if (typeof request.environment?.sights !== "function") return undefined;
      const snapKey: string | null = snapshotKeyOf(environment);
      let known =
        snapKey !== null
          ? sightsByKey.get(snapKey)
          : sightsByObj.get(environment);
      if (known === undefined) {
        known = traceRequest(request, () =>
          request.environment.sights(environment),
        );
        if (snapKey !== null) sightsByKey.set(snapKey, known);
        else sightsByObj.set(environment, known);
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
