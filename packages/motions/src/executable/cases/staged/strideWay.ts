import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionStance } from "../../../templates/locomotion/walking/AutoMovieMotionStance";
import { limbs } from "./limbs";

/** `AutoMovieMotionStance.step` for the person `a` from the begin of the staging: the act `goes`. Plain numbers are metres of the scene. */
export function strideWay(stride: strideWay.IStride): IAutoMovieStagingGroup {
  return AutoMovieMotionStance.step({ ...USUAL, ...stride, id: "goes", location: here(), from: STAGE_START, body: "a" });
}
export namespace strideWay {
  /** One step. What it leaves out is that of `USUAL`. */
  export type IStride = Pick<AutoMovieMotionStance.IStep, "side" | "to"> & Partial<typeof USUAL>;
}

/** The seconds, the depth, the height and the shares of the step of these cases. */
const USUAL: Pick<AutoMovieMotionStance.IStep, "still" | "loads" | "swings" | "bears" | "sinks" | "share" | "lift" | "landingShare"> = {
  still: 0.3,
  loads: 0.4,
  swings: 0.4,
  bears: 0.35,
  sinks: limbs.leg(0.065),
  share: 0.7,
  lift: 0.086,
  landingShare: 0.45,
};
