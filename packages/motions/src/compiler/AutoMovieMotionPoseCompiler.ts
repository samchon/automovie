import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRange,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compileHumanPoseQuery } from "../internal/motion-compiler/compileHumanPoseQuery";

/** Compile a standalone posture measurement before binding its performer or observations. */
export namespace AutoMovieMotionPoseCompiler {
  /** Live inputs and readers for each fixed query. Keep borrowed rig data immutable. */
  export interface IBindings {
    placement: (body: IAutoMovieMotionHumanBody) => (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanColliders.IPlaced[];
    distance: (body: IAutoMovieMotionHumanBody) => (bones: IAutoMovieResolvedBones) => (a: IAutoMovieVector3, b: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IDistance;
    display: (body: IAutoMovieMotionHumanBody, base?: IAutoMoviePose) => (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose;
    resolve: (context: IAutoMovieMotionHumanActionContext, base?: IAutoMoviePose) => (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose;
    hips: (context: IAutoMovieMotionHumanActionContext) => (posture: IAutoMovieMotionHumanPosture) => Record<AutoMovieHumanSide, IAutoMovieVector3>;
    lower: (context: IAutoMovieMotionHumanActionContext) => (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;
    carry: (posture: IAutoMovieMotionHumanPosture) => (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture;
    trajectory: (sample: IAutoMovieMotionHumanPose.ITrajectory["sample"]) => (t: number) => number[];
    rest: (context: IAutoMovieMotionHumanActionContext) => IAutoMovieResult<(posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null>;
    /** A posture's root rotation: its yaw about world +Y, then its pitch about the turned left axis and its roll about the turned forward axis. */
    heading: (posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">) => IAutoMovieQuaternion;
    /** A root rotation's yaw, pitch and roll, degrees, as `heading` composes them. */
    angles: (rotation: IAutoMovieQuaternion) => Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">;
    /** A lying body's yaw, pitch and roll at a heading and a turn about its long axis: `Ry(yaw) Rx(-90) Ry(turn)`. */
    lying: (props: IAutoMovieMotionHumanPose.ILying) => Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">;
    /** The body's own joint ranges: the first constrained occurrence of each joint in its skeleton. */
    limits: (context: IAutoMovieMotionHumanActionContext) => IAutoMovieMotionHumanLimits;
    /** One clinical range end of a joint, in degrees, or null where the joint has no such end. */
    limit: (props: IAutoMovieMotionHumanRange.ILimit) => number | null;
  }

  /** Bind fixed choices once. Reuse the result with independent bodies or samples. */
  export function compile<Q extends IAutoMovieMotionHumanPose.IQuery>(
    query: Q,
  ): IBindings[Q["type"]];
  export function compile(query: IAutoMovieMotionHumanPose.IQuery): IBindings[keyof IBindings] {
    return compileHumanPoseQuery(query);
  }
}
