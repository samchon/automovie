import type { IAutoMovieBoxExcludedSwivels } from "@automovie/interface";

export type ISwivelJoint = Omit<
  IAutoMovieBoxExcludedSwivels.IProps,
  "rotation"
>;
