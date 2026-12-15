import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";

/** Optional progress port installed by a preparation host for its own realm. */
export interface IAutoMoviePreparationHost {
  /** Report preparation events synchronously without changing the playback. */
  __automovieMotionProgress?: (event: IAutoMoviePreparationHost.IEvent) => void;
}

/** Progress messages shared by the Node and browser preparation hosts. */
export namespace IAutoMoviePreparationHost {
  /** A preparation stage, a timed placement or the performance's findings. */
  export type IEvent = IAction | IStage | IFindings;

  /** The first message starts an action. Its completion carries elapsed time. */
  export interface IAction {
    readonly type: "action";
    readonly performer: string;
    readonly act: string;
    readonly milliseconds?: number;
  }

  /** The next stage of mounting a named subject. */
  export interface IStage {
    readonly type: "stage";
    readonly subject: string;
    readonly stage: "create" | "inspection" | "renderer";
  }

  /** Diagnostics from a prepared performance or a cue reader. */
  export interface IFindings {
    readonly type: "findings";
    readonly errors: readonly IAutoMovieMotionError[];
  }
}
