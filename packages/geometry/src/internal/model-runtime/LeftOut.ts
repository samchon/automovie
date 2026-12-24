import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

/**
 * Thrown where a statement reads a part or a joint that was left out. That one is told
 * already, so whoever catches this names it as the cause.
 */
export class LeftOut {
  public readonly what: "part" | "joint";
  public readonly id: string;
  public readonly cause: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> | undefined;

  public constructor(
    what: LeftOut["what"],
    id: string,
    cause: LeftOut["cause"],
  ) {
    this.what = what;
    this.id = id;
    this.cause = cause;
  }
}
