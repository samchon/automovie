import type { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerSelection,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsMotionNaming,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import type { prepareBodyPlayers } from "./prepareBodyPlayers";

/** What the cuts of one scene have in common. Each part is prepared when first asked. */
export interface IStages {
  /** A compiled motion, ready to be named and read. */
  motion(compiled: IAutoMovieStagedMotion): IStages.IMotion;

  /** A compiled environment, with what its compiler tells. */
  environment(
    selection: IAutoMovieCompilerSelection<"environment">,
  ): ReturnType<IAutoMovieCompilerEnvironment["compile"]>;

  /** Drawn placements of a compiled environment, shared across plays of one production. */
  display(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<IAutoMovieCompilerEnvironment["display"]>;

  /** Repeated environment prototype instance sets, shared across plays of one production. */
  instances(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<IAutoMovieCompilerEnvironment["instances"]>;

  /** Closing room faces of one space in a compiled environment, memoized per space. */
  roomFaces?(
    environment: IAutoMovieCompiledEnvironment,
    spaceId: string,
  ): ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined;

  /** Spatial occurrence index memoized once per compiled environment across all shots (#8945). */
  occurrenceIndex?(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex>;

  /**
   * Collect Compiler dependencies of every cached or newly computed stage query
   * accessed synchronously during `operation`.
   */
  captureDependencies?<Value>(
    operation: () => Value,
  ): {
    readonly value: Value;
    readonly dependencies: readonly IAutoMovieCompilerDependency[];
  };
}

export namespace IStages {
  export interface IMotion {
    /** The motion with every link that a shot can name. */
    readonly whole: IAutoMovieStagedMotion;
    readonly names: ReturnType<typeof AutoMovieKinematicsMotionNaming.index>;
    readonly player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>;
    readonly playerFor: ReturnType<typeof prepareBodyPlayers>;
  }
}
