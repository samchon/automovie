import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKneelKey } from "../IKneelKey";
import type { IPhaseReading } from "./IPhaseReading";

export interface IFixed {
  body: IAutoMovieMotionHumanBody;
  standing: IAutoMovieMotionHumanPosture;
  forward: IAutoMovieVector3;
  feet: IKneelKey["feet"];
  yaw: number;
  at: (t: number) => IPhaseReading;
}
