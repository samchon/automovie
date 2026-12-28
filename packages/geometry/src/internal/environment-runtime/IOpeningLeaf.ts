import type { IAutoMovieVector3 } from "@automovie/interface";

/** What one joint of the model in an opening moves, at rest in the frame of the model. */
export interface IOpeningLeaf {
  /** The joint that moves it. */
  readonly id: string;
  /** The joint of the leaf that it hangs from. */
  readonly carrier: string | null;
  /** Its least corner across and up, in the middle of its depth. */
  readonly origin: IAutoMovieVector3;
  readonly width: number;
  readonly height: number;
  /** The range of the joint counted from its rest, in degrees where it turns and in metres where it slides. */
  readonly range: readonly [number, number];
  readonly axis: IAutoMovieVector3;
  /** Where its hinge stands from {@link origin}, or `null` for one that slides. */
  readonly pivot: IAutoMovieVector3 | null;
}
