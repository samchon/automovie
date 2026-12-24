import type { IAutoMovieVector3 } from "@automovie/interface";

/** The links that carry a frame, from the world outward. */
export interface IFrameWay {
  /** The links in order. A body that hangs on a link of another one follows that link. */
  readonly nodes: readonly IFrameWay.INode[];

  /** Place of the frame in the world when no link carries it. */
  readonly base: IAutoMovieVector3;

  /** Greatest distance of the frame from the last link, or from `base` without one. */
  readonly tail: number;
}
export namespace IFrameWay {
  /** One link of one body. */
  export interface INode {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link, 0 for the root. */
    readonly link: number;
  }
}
