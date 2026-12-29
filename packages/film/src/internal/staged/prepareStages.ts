import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRequest,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionNaming,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import { eachOwner } from "../binding/eachOwner";
import type { IStages } from "./IStages";
import { prepareBodyPlayers } from "./prepareBodyPlayers";

/**
 * Keep each motion and each environment that some shots of one request have in
 * common, so that a cut within a scene prepares neither again.
 *
 * `compileScenes` gives the cuts of a scene one compiled motion, so the motion
 * itself is its key. An environment is known by its place in the declarations.
 */
export function prepareStages(
  request: Pick<IAutoMovieCompilerRequest, "environment">,
): IStages {
  const motions: Map<IAutoMovieStagedMotion, IStages.IMotion> = new Map();
  const environments: Map<string, ReturnType<IStages["environment"]>> = new Map();
  const displays: Map<IAutoMovieCompiledEnvironment, ReturnType<IStages["display"]>> =
    new Map();
  const instanceSets: Map<IAutoMovieCompiledEnvironment, ReturnType<IStages["instances"]>> =
    new Map();
  const facesByEnvironment: Map<
    IAutoMovieCompiledEnvironment,
    Map<string, ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined>
  > = new Map();
  return {
    motion: (compiled): IStages.IMotion => {
      let known: IStages.IMotion | undefined = motions.get(compiled);
      if (!known) {
        // A shot can name and show links that the solve did without, because they only follow.
        const motion: IAutoMovieStagedMotion = AutoMovieKinematicsMotionPlaying.whole({ motion: compiled });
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
      let known: ReturnType<IStages["environment"]> | undefined = environments.get(key);
      if (!known) {
        known = request.environment.compile(selection);
        environments.set(key, known);
      }
      return known;
    },
    display: (environment): ReturnType<IStages["display"]> => {
      let known: ReturnType<IStages["display"]> | undefined = displays.get(environment);
      if (!known) {
        known = request.environment.display(environment);
        displays.set(environment, known);
      }
      return known;
    },
    instances: (environment): ReturnType<IStages["instances"]> => {
      let known: ReturnType<IStages["instances"]> | undefined =
        instanceSets.get(environment);
      if (!known) {
        known = request.environment.instances(environment);
        instanceSets.set(environment, known);
      }
      return known;
    },
    roomFaces: (environment, spaceId) => {
      if (typeof request.environment.roomFaces !== "function") return undefined;
      let bySpace = facesByEnvironment.get(environment);
      if (bySpace === undefined) {
        bySpace = new Map();
        facesByEnvironment.set(environment, bySpace);
      }
      if (bySpace.has(spaceId)) return bySpace.get(spaceId);
      const read = request.environment.roomFaces({ environment, spaceId });
      bySpace.set(spaceId, read);
      return read;
    },
  };
}
