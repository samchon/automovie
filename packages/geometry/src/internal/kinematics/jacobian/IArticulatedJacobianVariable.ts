import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One free scalar coordinate differentiated by an articulated Jacobian. */
export type IArticulatedJacobianVariable =
  | {
      readonly type: "joint";
      readonly bone: AutoMovieHumanoidBone;
      readonly axis: AutoMovieClinicalAxis;
    }
  | {
      readonly type: "rootRotation";
      readonly axis: IAutoMovieVector3;
      readonly frame: "world" | "facing" | "root";
    }
  | {
      readonly type: "rootTranslation";
      readonly axis: IAutoMovieVector3;
    }
  | {
      readonly type: "propAxis";
      readonly axis: IAutoMovieVector3;
      readonly origin: "prop" | "world";
    };
