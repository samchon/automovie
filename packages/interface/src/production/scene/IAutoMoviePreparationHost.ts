import type { IAutoMovieCompilerMotion } from "../../compiler/IAutoMovieCompilerMotion";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieStagingAddress } from "../../staging/report/IAutoMovieStagingAddress";

/** Optional progress port installed by a preparation host for its own realm. */
export interface IAutoMoviePreparationHost {
  /** Start an optional synchronous phase span. Call its closer even on refusal. */
  __automovieMotionPhase?(
    phase: IAutoMoviePreparationHost.Phase,
    performer: string,
    act: string,
  ): () => void;

  /** Completed clock diagnoses, including repeated rows for one authored action. */
  __automovieMotionDiagnosis?(
    id: string,
    rows: readonly IAutoMovieCompilerMotion.IOutcome[],
  ): void;

  /** Report preparation events synchronously without changing the playback. */
  __automovieMotionProgress?: (event: IAutoMoviePreparationHost.IEvent) => void;
}

/** Progress messages shared by the Node and browser preparation hosts. */
export namespace IAutoMoviePreparationHost {
  /**
   * Name of a preparation step, supplied by the step itself, such as
   * `alignment`. A host counts and times whatever steps a take reports.
   */
  export type Phase = string;

  /**
   * A preparation stage, a timed placement, a part of the work on a staging or the
   * performance's findings.
   */
  export type IEvent = IAction | IStage | IStatement | IFindings;

  /** The first message starts an action. Its completion carries elapsed time. */
  export interface IAction {
    readonly type: "action";
    readonly performer: string;
    readonly act: string;
    readonly milliseconds?: number;
  }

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
