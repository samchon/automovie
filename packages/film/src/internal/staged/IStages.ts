import type { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieResult,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsMotionNaming,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import type { IScenePopulations } from "../populations/IScenePopulations";
import type { prepareBodyPlayers } from "./prepareBodyPlayers";
import type { prepareReplacementLookup } from "./prepareReplacementLookup";

/** What the cuts of one scene have in common. Each part is prepared when first asked. */
export interface IStages {
  /** The generation of the production before the first scene was compiled. */
  readonly checkRevision?: () => IAutoMovieCompilerFinding<"stale"> | undefined;

  /** A compiled motion, ready to be named and read. */
  motion(compiled: IAutoMovieStagedMotion): IStages.IMotion;

  /** Shared only within a single published layout and declared space. */
  readonly replacements?: typeof prepareReplacementLookup;

  /** A compiled environment, with what its compiler tells. */
  environment(
    selection: IAutoMovieCompilerSelection<"environment">,
  ): ReturnType<IAutoMovieCompilerEnvironment["compile"]>;

  /** Detached input of this scoped publication, including its recorded misses. */
  declaration(
    selection: IAutoMovieCompilerSelection<"environment">,
    read: () => IStages.Declaration,
  ): IStages.Declaration;

  /** Present each distinct layout and each failed use in original occurrence order. */
  timeline(
    declaration: IAutoMovieEnvironmentDeclaration,
    root: string,
    states: readonly IAutoMovieStagedMotion.IEnvironmentState[],
    visit: (layout: IStages.ILayout) => void,
  ): readonly IStages.ISpan[];

  /** Drawn placements of a compiled environment, shared across plays of one production. */
  display(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<IAutoMovieCompilerEnvironment["display"]>;

  /** Repeated environment prototype instance sets, shared across plays of one production. */
  instances(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<IAutoMovieCompilerEnvironment["instances"]>;

  /**
   * Crowds of a scene in one environment, compiled once for all of its shots (#8817).
   * Models are hashed and measured once per publication across all scenes.
   */
  populations?(input: IScenePopulations.IRequest): IScenePopulations;

  /** Closing room faces of one space in a published environment. */
  roomFaces?(
    environment: IAutoMovieCompiledEnvironment,
    spaceId: string,
  ): ReturnType<IAutoMovieCompilerEnvironment["roomFaces"]> | undefined;

  /** Retained snapshot posed at one instant/state without mutating the source snapshot (#8892-#8894). */
  pose?(
    request: IAutoMovieCompilerEnvironment.IPose,
  ): ReturnType<IAutoMovieCompilerEnvironment["pose"]> | undefined;

  /** Bind moving placements while this play still owns its compiler trace. */
  preparePose?(
    ...args: Parameters<NonNullable<IAutoMovieCompilerEnvironment["preparePose"]>>
  ): IStages.PoseReader | undefined;

  /** Active sight demands evaluated on one published environment. */
  sights?(
    environment: IAutoMovieCompiledEnvironment,
  ): ReturnType<IAutoMovieCompilerEnvironment["sights"]> | undefined;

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
  export type Declaration = IAutoMovieResult<
    IAutoMovieEnvironmentDeclaration | null,
    IAutoMovieCompilerFinding,
    null
  >;
  export type PoseReader = ReturnType<NonNullable<IAutoMovieCompilerEnvironment["preparePose"]>>;

  export interface ILayout {
    readonly declaration: IAutoMovieEnvironmentDeclaration;
    readonly result: ReturnType<IAutoMovieCompilerEnvironment["compile"]>;
    readonly dependency: IAutoMovieCompilerDependency;
  }

  export interface ISpan {
    readonly from: number;
    readonly layout: ILayout | null;
  }

  export interface IMotion {
    /** The motion with every link that a shot can name. */
    readonly whole: IAutoMovieStagedMotion;
    readonly names: ReturnType<typeof AutoMovieKinematicsMotionNaming.index>;
    readonly player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>;
    readonly playerFor: ReturnType<typeof prepareBodyPlayers>;
  }
}
