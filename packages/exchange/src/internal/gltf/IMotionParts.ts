import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

/** What a file holds of motion. */
export interface IMotionParts {
  /** Every node with its local rest, in source order. */
  nodes: IAutoMovieExternalMotionNodeInspection[];
  /** One clip for each animation, in source order. */
  takes: IAutoMovieClip[];
}
