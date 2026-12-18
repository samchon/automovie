import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFlightLandingFoot } from "./IFlightLandingFoot";

/** A two-foot landing from a touchdown posture and its downward speed. */
export interface IFlightLanding {
  start: number;
  end: number;
  clockEnd: number;
  posture: IAutoMovieMotionHumanPosture;
  speed: number;
  feet: Readonly<Record<AutoMovieHumanSide, IFlightLandingFoot>>;
  depth?: number;
  on?: IAutoMovieMotionHumanContactWindowPropSupport;
}
