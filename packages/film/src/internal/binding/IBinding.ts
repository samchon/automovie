import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMovieSceneMedium,
  IAutoMovieScenePopulation,
  IAutoMovieSceneSky,
  IAutoMovieShot,
  IAutoMovieShotBound,
  IAutoMovieStagingBody,
  IAutoMovieStagingCompilation,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  /** What happens in the scene. */
  readonly staging: IBinding.IPlayed;
  /** The scenes that went before, the one right before it first. Empty where nothing went before. */
  readonly before: readonly IBinding.IEarlier[];
  /** Linked continuation prefix node rooted at this shot's own scene. */
  readonly chain?: IBinding.IEarlierNode;
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
  /** Minimum viewing distances in metres declared on environment backdrop objects, keyed by entry id or JSON path. */
  readonly backdropLimits?: ReadonlyMap<string, number>;
  /** Wildcard backdrop viewing-distance patterns for generated repeated child spaces (#8923). */
  readonly backdropPatterns?: readonly {
    readonly segments: readonly (string | null)[];
    readonly limit: number;
  }[];
  /** Physical sky authored on the shot's scene, if any (#8924). */
  readonly sceneSky?: IAutoMovieSceneSky;
  /** Participating air media authored on the shot's scene, if any (#8924). */
  readonly sceneMedia?: readonly IAutoMovieSceneMedium[];
  /** Crowds authored on the shot's scene, if any (#8817). */
  readonly scenePopulations?: readonly IBinding.IPopulation[];
  /** Every body of the staging that has a picture. */
  readonly models: readonly {
    readonly id: string;
    readonly selection: IAutoMovieCompilerSelection<IBinding.Subject>;
  }[];
  readonly shot: IAutoMovieCompilerQueryContext.IData<Omit<IAutoMovieShot, "scene">>;
  readonly range: ISourceRange;
}

export namespace IBinding {
  /** Every model-source declaration target accepted by {@link IAutoMovieCompilerModel}. */
  export type Subject = Extract<
    IAutoMovieCompilerModel.ISource,
    IAutoMovieCompilerSelection<IAutoMovieDeclaration["type"]>
  >["target"];

  /** A crowd as it is declared, with the declarations behind its model ids. */
  export interface IPopulation {
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieScenePopulation>;
    /** Declared models by the ids of the design. An id without a declaration is absent. */
    readonly models: ReadonlyMap<string, IAutoMovieCompilerSelection<IBinding.Subject>>;
  }

  /** A scene from which a later one goes on. */
  export interface IEarlier {
    readonly scene: IAutoMovieCompilerSelection<"scene">;
    readonly staging: IAutoMovieCompilerSelection<"staging">;
    /** The moment of this scene at which the later one begins. */
    readonly at: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>;
  }

  /** Shared linked continuation prefix node for one scene in a bound edit. */
  export interface IEarlierNode {
    readonly key: string;
    readonly scene: IAutoMovieCompilerSelection<"scene">;
    readonly staging: IAutoMovieCompilerSelection<"staging">;
    /** Moment of `earlier` at which this scene begins, when `earlier` is non-null. */
    readonly at?: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>;
    readonly earlier: IEarlierNode | null;
  }

  /** What film reads of a staging beside its compilation. */
  export interface IStaging {
    readonly selection: IAutoMovieCompilerSelection<"staging">;
    readonly tolerance: IAutoMovieTolerance;
    /** The placement of the environment that a body stands for, by the id of the body. */
    readonly replaces: ReadonlyMap<string, IAutoMovieStagingBody.IPlacement>;
    /** Ids of the bodies that are the environment of the scene itself. */
    readonly grounds: ReadonlySet<string>;
    /** A body already owns the environment's fallback id in another role or scope. */
    readonly shadowedGround?: boolean;
  }

  /** A staging with its compilation. */
  export interface IPlayed extends IStaging {
    /** What the compiler was asked, with the motion at whose state the staging begins. */
    readonly asked: IAutoMovieCompilerStaging.IRequest;
    readonly compiled: IAutoMovieStagingCompilation;
  }

  /** A shot as it is declared, before its scene is compiled. */
  export interface IProjected extends Omit<IBinding, "staging" | "range"> {
    readonly staging: IStaging;
  }
}
