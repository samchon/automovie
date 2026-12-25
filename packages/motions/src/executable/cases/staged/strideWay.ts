import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionStance } from "../../../templates/locomotion/walking/AutoMovieMotionStance";

/** `AutoMovieMotionStance.step` for the person `a` from the begin of the staging: the act `goes`. Plain numbers are metres of the scene. */
export function strideWay(stride: strideWay.IStride): IAutoMovieStagingGroup {
  return AutoMovieMotionStance.step({ ...stride, id: "goes", location: here(), from: STAGE_START, body: "a" });
}
export namespace strideWay {
  /** One step. */
  export type IStride = Omit<AutoMovieMotionStance.IStep, "id" | "location" | "from" | "until" | "body" | "stood">;
}
