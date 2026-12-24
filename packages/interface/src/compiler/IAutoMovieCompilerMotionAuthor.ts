import type {
  IAutoMovieConstraintError,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieResult,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Turn an expression and speech into the weights of a face. */
export interface IAutoMovieCompilerMotionAuthor {
  /** Resolve facial channels for a morph-only target using the same rules as a rig read. */
  expression(
    input: IAutoMovieCompilerMotion.IExpression,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;

  /** Sum MPEG-4 viseme contributions by channel before display clamping for lip-sync measurement. */
  visemes(
    input: IAutoMovieHumanVisemeWeights,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;
}
