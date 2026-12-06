import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";

export type IRadialIntegral = Pick<
  IAutoMovieIntegrateRadialField.IOutput,
  "integral" | "gradient"
>;
