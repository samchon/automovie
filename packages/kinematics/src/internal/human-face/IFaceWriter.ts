import type {
  AutoMovieFacialControlChannel,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

/** One expression part as curves over the film clock. */
export interface IFaceWriter {
  readonly action: string;
  readonly path: readonly (string | number)[];
  readonly tier: NonNullable<IAutoMovieMotionHumanPartExpression["props"]["priority"]>;

  /** The channels it names, in the order of its weights. */
  readonly channels: readonly AutoMovieFacialControlChannel[];
  readonly start: number;

  /** Where its action stops owning the channels: its own end, or the cut. */
  readonly stop: number;

  /** Where nothing of it shows any more, after the release of a cut. */
  readonly end: number;

  /** What it shows at a film second; null while it shows nothing. */
  at(second: number): IFaceWriter.ISample | null;
}

export namespace IFaceWriter {
  export interface ISample {
    /** How far it takes its channels, in `[0, 1]`. */
    readonly presence: number;

    /** Its share of each channel, never above its presence. */
    readonly weights: readonly number[];
  }
}
