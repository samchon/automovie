import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

/** Selected clip and inspected nodes for the requested skeleton mapping. */
export interface IValidateMotionBindingProps {
  decision: IAutoMovieExternalMotionAdoptionDecision;
  take: IAutoMovieClip;
  nodes: IAutoMovieExternalMotionNodeInspection[];
}
