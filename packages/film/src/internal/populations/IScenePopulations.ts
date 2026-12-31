import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFindings } from "../diagnostics/IFindings";

/** The crowds of one scene in one published environment, compiled for all of its shots. */
export interface IScenePopulations extends IFindings {
  /** In declared order. A crowd without any member is left out and told. */
  readonly crowds: readonly IScenePopulations.IHeld[];
}

export namespace IScenePopulations {
  /** A compiled crowd with the seats of it that something can carry. */
  export interface IHeld {
    readonly crowd: IAutoMovieFilmView.ICrowd;
    readonly riders: readonly IScenePopulations.ISeat[];
  }

  /** Where one seated member belongs. */
  export interface ISeat {
    readonly slot: number;
    readonly path: IAutoMovieEnvironmentAnchor["path"];

    /** The anchor in the world at rest, before any ground raises its member. */
    readonly frame: IAutoMovieRigidTransform;
  }

  /** What one compilation reads. */
  export interface IRequest {
    readonly scene: IAutoMovieCompilerSelection<"scene">;
    readonly declared: readonly IBinding.IPopulation[];

    /** The bodies of the staging by id, which a hero names. */
    readonly bodies: Pick<ReadonlyMap<string, unknown>, "has">;

    /** The environment of the scene, or null without one. */
    readonly environment: IScenePopulations.IEnvironment | null;

    /** Whether a path of the environment lies on something that can move in this scene. */
    readonly rides: (path: IAutoMovieEnvironmentAnchor["path"]) => boolean;
  }

  export interface IEnvironment {
    /** Id of the declaration, which the binding of a design names. */
    readonly id: string;
    readonly compiled: IAutoMovieCompiledEnvironment;
  }
}
