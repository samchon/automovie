import type { IAutoMovieCompilerMotion } from "../../compiler/IAutoMovieCompilerMotion";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";

/** Optional progress port installed by a preparation host for its own realm. */
export interface IAutoMoviePreparationHost {
  /** Start an optional synchronous phase span. Call its closer even on refusal. */
  __automovieMotionPhase?(
    phase: IAutoMoviePreparationHost.Phase,
    performer: string,
    act: string,
  ): () => void;

  /** Completed clock diagnoses, including repeated rows for one authored action. */
  __automovieMotionDiagnosis?(id: string, rows: readonly IAutoMovieCompilerMotion.IOutcome[]): void;

  /** Report preparation events synchronously without changing the playback. */
  __automovieMotionProgress?: (event: IAutoMoviePreparationHost.IEvent) => void;
}

/** Progress messages shared by the Node and browser preparation hosts. */
export namespace IAutoMoviePreparationHost {
  /** Work outside an ordinary placement, including nested partner requests. */
  export type Phase = "state" | "proximity" | "alignment" | "alignmentTrial" | "settlement" | "replanning"
    | "subjectBinding" | "humanTracks" | "catchBinding" | "performanceBinding";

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
