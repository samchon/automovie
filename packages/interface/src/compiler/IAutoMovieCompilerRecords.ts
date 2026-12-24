import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieMotionInterval } from "../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";

/**
 * Where a part of the compiler registers what it computes, so that nothing is
 * computed twice and an edit computes only what it reaches.
 *
 * It stands on the registry of the session. A registered computation is called
 * like a function. Whether its answer was computed or kept never shows in the
 * answer.
 */
export interface IAutoMovieCompilerRecords {
  /**
   * Register one computation under a name that no other one has.
   *
   * The returned function must be called with the context of the running
   * request. What it reads through that context decides when its answer is
   * computed again. An equal new answer stops the effect of an edit.
   *
   * A failure is kept like a success, with the value that it may bring.
   */
  record<Input, Output, Kind extends string, Fallback = null>(
    definition: IAutoMovieCompilerRecords.IDefinition<Input, Output, Kind, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
}
export namespace IAutoMovieCompilerRecords {
  /** One computation. */
  export interface IDefinition<
    Input,
    Output,
    Kind extends string,
    Fallback = null,
  > {
    /** Name of the service, unique in the session. */
    readonly name: string;

    /**
     * The identity of an input. Inputs with one identity are versions of one
     * thing, so an edit replaces the old answer and leaves none behind. Absent,
     * the content of the input is its identity.
     */
    readonly identity?: (input: Input) => string;

    /**
     * Compute the answer from the input and from what the context reads. It has
     * no other source and no effect.
     */
    readonly compute: (
      context: IAutoMovieCompilerQueryContext,
      input: Input,
    ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;

    /**
     * The seconds in which two answers differ, for an answer over time. An empty list
     * says that they are equal, which nobody else can tell of a runtime object.
     * Absent, plain answers are compared, and a runtime object always differs.
     */
    readonly differs?: (
      before: Output,
      after: Output,
    ) => readonly IAutoMovieMotionInterval[];

    /** Keep a runtime object that is no plain data, as the registry defines it. */
    readonly opaque?: boolean;
  }
}
