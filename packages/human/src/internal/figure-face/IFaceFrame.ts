import type { IAutoMovieVector3 } from "@automovie/interface";

/** What the marks of a face are measured from, in the frame of the head: +X left, +Y up, +Z ahead. */
export interface IFaceFrame {
  /** Breadth, height and depth of the drawn head, metres. */
  readonly size: IAutoMovieVector3;

  /** Centres of the eyes of the person. */
  readonly eyes: { readonly left: IAutoMovieVector3; readonly right: IAutoMovieVector3 };

  /** Whether the rig turns the eyes as joints. Otherwise weights of the face turn them. */
  readonly turning: boolean;

  /** Where the nose stands. */
  readonly nose: IAutoMovieVector3;

  /** The middle of the closed mouth. */
  readonly mouth: IAutoMovieVector3;
}
