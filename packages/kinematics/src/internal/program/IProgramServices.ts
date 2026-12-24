import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionBinding,
  IAutoMovieMotionCommand,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOutput,
  IAutoMovieMotionTrack,
} from "@automovie/interface";

/** Invocation-local access to prepared domain operations. */
export interface IProgramServices {
  track?(
    track: IAutoMovieMotionTrack,
    command: Extract<Context.IData<IAutoMovieMotionCommand>, { type: "curve" | "hold" }>,
  ): void;
  evaluate(
    command: Extract<Context.IData<IAutoMovieMotionCommand>, { type: "compose" | "solve" | "agenda" }>,
    occurrence: IAutoMovieMotionOccurrence,
    input: (
      name: string,
    ) => Context.IData<IAutoMovieMotionBinding> | IAutoMovieMotionOutput | undefined,
    slot: (id: string) => IAutoMovieMotionOutput | undefined,
  ): IAutoMovieMotionOutput | null;
}
