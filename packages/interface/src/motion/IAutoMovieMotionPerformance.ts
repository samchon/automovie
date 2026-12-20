import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMoviePose } from "../pose";
import type { IAutoMovieMotionPlacement } from "./IAutoMovieMotionPlacement";
import type { IAutoMovieMotionSpawn } from "./IAutoMovieMotionSpawn";
import type { IAutoMovieMotionBinding } from "./command/IAutoMovieMotionBinding";
import type { IAutoMovieMotionDefinition } from "./command/IAutoMovieMotionDefinition";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/** A performance depends only on the stage it explicitly requests. */
export interface IAutoMovieMotionPerformance extends IAutoMovieCompilerNode {
  readonly type: "performance";
  /** Omit for independent motion. An unresolved support or fixture refuses. */
  readonly environment?: IAutoMovieCompilerUse<IAutoMovieEnvironmentDeclaration>;
  readonly performers: readonly IAutoMovieMotionPerformance.IPerformer[];
  /** Empty or absent keeps all motion kinematic. */
  readonly simulations?: readonly IAutoMovieMotionHumanSimulationWindow[];
}

export namespace IAutoMovieMotionPerformance {
  /** A placement owns initial conditions and stream identity independently. */
  export interface IPerformer extends IAutoMovieCompilerNode {
    /** Refuse duplicate control of one placement or motion of a welded part. */
    readonly source: IAutoMovieMotionSpawn | IAutoMovieMotionPlacement;
    /** Omit for the subject's rest pose. */
    readonly pose?: IAutoMoviePose;
    /** No stochastic variation without a declared stream. */
    readonly seed?: number;
    /** An empty track holds the entry pose. */
    readonly actions: readonly IAction[];
  }

  /** One call on a performer's film clock. Repeated calls retain distinct ids. */
  export interface IAction extends IAutoMovieCompilerNode {
    readonly program: IAutoMovieCompilerUse<IAutoMovieMotionDefinition>;
    readonly bindings: readonly IAutoMovieMotionBinding[];
    /** A role within a shared act. Omit for an independent action. */
    readonly role?: string;
    /** Id of the action to overlay on this performer. Omit for the base track. */
    readonly overlay?: string;
    /** Film seconds or a cue. Omit to continue from the preceding exit. */
    readonly at?: number | ICue;
    /** Omit to let the compiler select from feasible durations in seconds. */
    readonly duration?: number;
  }

  /** Reference a named action or event without a dependency on an edit. */
  export interface ICue {
    readonly performer: string;
    readonly anchor: string;
    readonly calls: readonly string[];
    readonly iterations: readonly ("first" | "last" | number)[];
    readonly name: string;
    /** Signed film seconds after the selected occurrence. */
    readonly offset: number;
  }
}
