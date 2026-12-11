import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";

/** Carries typed motion findings through composition preparation. */
export class PlaygroundMotionRefusal extends Error {
  public constructor(public readonly errors: readonly IAutoMovieMotionError[]) {
    super(errors.map(AutoMovieMotionHumanRefusal.message).join("\n"));
    this.name = "PlaygroundMotionRefusal";
  }

  /** Read the admitted motion or propagate all of its findings. */
  public static read<T>(
    result: IAutoMovieResult<T, IAutoMovieMotionError, unknown>,
  ): NonNullable<T> {
    if (!result.success) throw new PlaygroundMotionRefusal(result.errors);
    if (result.value === null || result.value === undefined)
      throw new Error("Successful motion preparation returned no value");
    return result.value;
  }
}
