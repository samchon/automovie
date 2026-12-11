import type {
  IAutoMovieConstraintError,
  IAutoMovieErrorRange,
  IAutoMovieResult,
} from "@automovie/interface";

/** Retain SDK constraints at the gallery boundary. */
export class PlaygroundConstraintRefusal extends Error {
  public constructor(
    public readonly subject: string,
    public readonly errors: readonly PlaygroundConstraintRefusal.IFinding[],
  ) {
    super(
      errors
        .map(({ path, reason, fix }) => `${subject}: ${path} ${reason}; ${fix}`)
        .join("\n"),
    );
    this.name = "PlaygroundConstraintRefusal";
  }

  /** Return the admitted value or all constraints on the authored subject. */
  public static read<T>(
    result: IAutoMovieResult<T, PlaygroundConstraintRefusal.IFinding, unknown>,
    subject: string,
  ): T {
    if (!result.success) throw new PlaygroundConstraintRefusal(subject, result.errors);
    return result.value;
  }
}

export namespace PlaygroundConstraintRefusal {
  /** An SDK constraint and the range it may provide. */
  export interface IFinding extends IAutoMovieConstraintError {
    readonly feasible?: IAutoMovieErrorRange | null;
  }
}
