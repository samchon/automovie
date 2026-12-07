import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose,
} from "@automovie/interface";

export interface IPostureFootKey<Effector extends string, Link extends string> {
  time: number;
  type: "pass" | "stop";
  pose: IAutoMovieMotionPose<Link>;
  frame: IAutoMovieEntity.IPosed<Link, string>;
  planted: readonly Effector[] | undefined;
  seated: boolean;
}
