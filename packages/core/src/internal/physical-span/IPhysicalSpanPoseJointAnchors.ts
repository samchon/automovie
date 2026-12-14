import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A joint with its two anchors and the places of its two bones' poses. */
export interface IPhysicalSpanPoseJointAnchors {
  parent: number;
  child: number;
  parentAnchor: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  childAnchor: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
