import type {
  IAutoMovieFitDigitToTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IDigitRig } from "./IDigitRig";

export interface IDigitFit extends Omit<
  IAutoMovieFitDigitToTarget.IInput,
  "pose" | "target" | "normal" | "plane" | "rig"
> {
  rig?: IDigitRig;
  forward?: IAutoMovieVector3;
  contactTolerance?: number;
}
