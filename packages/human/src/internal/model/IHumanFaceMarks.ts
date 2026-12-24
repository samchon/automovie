import type { IAutoMovieVector3 } from "@automovie/interface";

/** Marks on a level head that the keypoint pictures show, from the middle between both eyes, in metres: left, up and forward. */
export interface IHumanFaceMarks {
  /** Tip of the nose. */
  readonly nose: IAutoMovieVector3;

  /** Notch over the tragus of the left ear. The right one is its image. */
  readonly ear: IAutoMovieVector3;
}
