import {
  AutoMovieHumanoidBone,
  IAutoMovieClip,
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";
import {
  prepareSkeletonPoseResolutionSkeletonPose,
} from "../../kinematics/internal/prepareSkeletonPoseResolutionSkeletonPose";
import type { ParentPath } from "./ParentPath";

/*
 * The per-node lookups and sinks a follow bake shares within one call.
 */
export interface ICoupleContext {
  /*
   * Scene nodes by id; every coupling parent is one.
   */
  nodes: ReadonlyMap<string, IAutoMovieSceneNode>;

  /*
   * Compiled pose motions by node id; a missing entry holds the rest pose.
   */
  motions: Record<string, IAutoMovieMotion>;

  /*
   * A node's rig, or null when it has none.
   */
  skeleton: (node: string) => IAutoMovieSkeleton | null;

  /*
   * A node's clinical-axis remap; absent, the humanoid table applies.
   */
  jointAxes?: (
    node: string,
  ) => Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> | undefined;

  /*
   * A node's clinical rest-frame remap; absent, the rig's own frames apply.
   */
  restFrames?: (
    node: string,
  ) => Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> | undefined;

  /*
   * Optional genuine static-rig producer supplied after the owning shot's
   * admission.
   */
  prepareRig?: typeof prepareSkeletonPoseResolutionSkeletonPose.run;

  /*
   * The shot's length in seconds.
   */
  duration: number;

  /*
   * The baked world path of a parent that is itself coupled, else undefined.
   */
  parentPathOf: (parent: string) => ParentPath | undefined;

  /*
   * Records one baked clip as driving `child`.
   */
  keep: (child: string, clip: IAutoMovieClip) => void;
}
