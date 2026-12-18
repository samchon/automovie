import type { IAutoMovieJoint } from "@automovie/interface";

export type SingleJoint = Extract<
  IAutoMovieJoint,
  { readonly type: "revolute" | "continuous" | "prismatic" }
>;
