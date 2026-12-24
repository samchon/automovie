import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { MotionEnvelope } from "../performance/MotionEnvelope";

/** Each optional bound must include the entire placed motion over the interval. */
export interface IClearanceEnvelope extends Pick<MotionEnvelope, "bound"> {
  /** Maximum m/s within the given radius in metres about the carrier origin. */
  footSpeed?(
    performer: string,
    bone: AutoMovieHumanoidBone,
    radius: number,
    start: number,
    end: number,
  ): number | null;
  /** Maximum m/s over the complete assembly, including root transport and joint motion. */
  propSpeed?(prop: string, start: number, end: number): number | null;
}
