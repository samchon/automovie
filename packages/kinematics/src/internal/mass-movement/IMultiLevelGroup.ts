import type { IAutoMovieVector3 } from "@automovie/interface";

/** One constant-height group of plain upward contacts in the gravity level frame. */
export interface IMultiLevelGroup {
  /** Level height along the gravity-up axis, metres. */
  readonly height: number;

  /** Plain upward contacts lying at this height. */
  readonly contacts: readonly IMultiLevelGroup.IContact[];
}

export namespace IMultiLevelGroup {
  /** One plain upward contact pre-transformed into the gravity level frame. */
  export interface IContact {
    /** Contact corners in the gravity level frame. */
    readonly corners: readonly IAutoMovieVector3[];

    /** Contact unit normal in the gravity level frame. */
    readonly normal: IAutoMovieVector3;

    /** Static friction coefficient. */
    readonly friction: number;
  }
}
