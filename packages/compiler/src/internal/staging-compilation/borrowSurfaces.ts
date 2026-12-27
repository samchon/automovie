import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

/**
 * A prepared body may outlive a pose record. Lend each surface to the record
 * that actually reads it, at most once, and forget it when that call ends.
 */
export function borrowSurfaces() {
  type Ask<Value> = (context: IAutoMovieCompilerQueryContext) => Value;
  let active: {
    readonly context: IAutoMovieCompilerQueryContext;
    loans?: Map<Ask<object>, object>;
  } | undefined;

  return {
    during<Result>(
      context: IAutoMovieCompilerQueryContext,
      run: () => Result,
    ): Result {
      const outer = active;
      active = { context };
      try {
        return run();
      } finally {
        active = outer;
      }
    },
    read<Value extends object>(ask: Ask<Value>): Value {
      const frame = active;
      if (!frame) throw new Error("Surface requested outside a pose");
      const known = frame.loans?.get(ask);
      // Each prepared accessor always returns its own surface type.
      if (known !== undefined) return known as Value;
      const answer = ask(frame.context);
      (frame.loans ??= new Map()).set(ask, answer);
      return answer;
    },
  };
}
