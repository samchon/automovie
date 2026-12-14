import type {
  IAutoMovieMotionGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IMeasurePhysicalJointLimitsAxis {
  axis: "x" | "y" | "z";
  at: number;
  read: (v: IAutoMovieVector3) => number;
  range:
    | IAutoMovieMotionGeometry["joints"][number]["axes"][number]
    | undefined;
}
