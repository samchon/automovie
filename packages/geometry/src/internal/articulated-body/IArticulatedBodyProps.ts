import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What an articulated body is prepared from. */
export interface IArticulatedBodyProps {
  readonly skeleton: IAutoMovieSkeleton;
  readonly jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  readonly restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  /** The joints that may change. A joint without a range keeps its reference. */
  readonly bones: ReadonlySet<AutoMovieHumanoidBone>;
  constraint(bone: AutoMovieHumanoidBone): IAutoMovieJointConstraint | null;
  /** Mass-bearing segments, centres in their bone's frame. */
  readonly segments: readonly {
    readonly bone: AutoMovieHumanoidBone;
    readonly mass: number;
    readonly centre: IAutoMovieVector3;
  }[];
  /** Metres of root travel that weigh as much as half of a joint's range. */
  readonly stride: number;
}
