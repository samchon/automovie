import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCommand,
  IAutoMovieMotionParameter,
} from "@automovie/interface";

/** A resolved program without retained caller locations, handles or solver state. */
export interface IMotionProgram {
  readonly id: string;
  readonly parameters: readonly IAutoMovieMotionParameter[];
  readonly commands: readonly Context.IData<IAutoMovieMotionCommand>[];
  readonly outputs: readonly string[];
  /** One entry per command. Choice children follow case order. */
  readonly children: readonly (readonly IMotionProgram[])[];
}
