import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

/**
 * Thrown where a statement reads a part or a joint that was left out. That one is told
 * already, so whoever catches this names it as the cause.
 */
export class LeftOut extends Error {
  public readonly what: "part" | "joint";
  public readonly id: string;
  public override readonly cause: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> | undefined;

  public constructor(
    what: LeftOut["what"],
    id: string,
    cause: LeftOut["cause"],
  ) {
    super("The " + what + " " + id + " is left out.");
    this.what = what;
    this.id = id;
    this.cause = cause;
  }
}
