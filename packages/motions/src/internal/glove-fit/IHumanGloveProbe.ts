import type {
  AutoMovieHumanoidBone,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One modeled glove-contact shape, with a conservative local enclosing box. */
export interface IHumanGloveProbe {
  bone: AutoMovieHumanoidBone;
  shape: string;
  digit: boolean;
  bounds(pose: IAutoMovieRigidTransform): IAutoMoviePropBox;
  corners: readonly IAutoMovieVector3[];
  lever: number;

  /** The index of its bone's frame among the frames one placement returns. */
  slot: number;

  /** Its shape's frame in its bone's frame. */
  local: IAutoMovieRigidTransform;
}
