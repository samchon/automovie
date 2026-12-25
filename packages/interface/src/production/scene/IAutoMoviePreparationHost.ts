import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieStagingAddress } from "../../staging/report/IAutoMovieStagingAddress";

/** Optional progress port installed by a preparation host for its own realm. */
export interface IAutoMoviePreparationHost {
  /** Report preparation events synchronously without changing the playback. */
  __automovieMotionProgress?: (event: IAutoMoviePreparationHost.IEvent) => void;
}

/** Progress messages shared by the Node and browser preparation hosts. */
export namespace IAutoMoviePreparationHost {
  /** A stage of preparation, a part of the work on a staging, or findings. */
  export type IEvent = IStage | IStatement | IFindings;

  /**
   * One part of the work on a staging. The first message starts it. Its completion
   * carries elapsed time.
   */
  export interface IStatement {
    readonly type: "statement";

    /** Id of the staging. */
    readonly staging: string;

    /** Name of the part, given by whatever does the work. */
    readonly part: string;

    /** The statement that the part is for, or `null` for the whole staging. */
    readonly address: IAutoMovieStagingAddress | null;

    /** @minimum 0 */
    readonly milliseconds?: number;
  }

  /** The next stage of work on a named subject, such as mounting it. */
  export interface IStage {
    readonly type: "stage";

    /** What does the work, such as `human.skin`; the draw page when absent. */
    readonly producer?: string;

    /** The subject that the work is for. */
    readonly subject: string;

    /** Name of the stage, given by the producer. */
    readonly stage: string;

    /** How far a stage of countable steps has come. */
    readonly count?: IStageCount;
  }

  /** Finished steps of a stage and how many it has. */
  export interface IStageCount {
    /**
     * Steps that are finished.
     *
     * @minimum 0
     */
    readonly done: number;

    /**
     * All steps of the stage.
     *
     * @minimum 1
     */
    readonly total: number;
  }

  /** Diagnostics from a prepared performance or a cue reader. */
  export interface IFindings {
    readonly type: "findings";
    readonly errors: readonly IAutoMovieMotionError[];
  }
}
