import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightLandingFoot } from "./IFlightLandingFoot";

export interface IFlightLanding {
  start: number;
  end: number;
  clockEnd: number;
  posture: IAutoMovieMotionHumanPosture;
  /** The root's velocity at the touchdown, metres per second. */
  velocity: IAutoMovieVector3;
  feet: Readonly<Record<AutoMovieHumanSide, IFlightLandingFoot>>;
  depth?: number;
  on?: IAutoMovieMotionHumanContactWindowPropSupport;
}
