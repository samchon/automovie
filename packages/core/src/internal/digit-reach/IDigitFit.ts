import type { IAutoMovieFitDigitToTarget } from "@automovie/interface";

export type IDigitFit = Omit<
  IAutoMovieFitDigitToTarget.IInput,
  "pose" | "target" | "normal" | "plane"
>;
