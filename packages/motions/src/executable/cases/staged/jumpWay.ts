import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { jumpTop } from "../../../internal/locomotion/jumpTop";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";

/** `AutoMovieMotionJump` for the person `a` while the hands do something else: the act `goes`. */
export function jumpWay({ from = STAGE_START, still = 0.3, dips = 0.215, sinks, pushes = 0.3, step, ...jump }: jumpWay.IJump): IAutoMovieStagingGroup {
  return AutoMovieMotionJump.jump({
    ...jump, id: "goes", location: here(), from, body: "a", stood: STAGE_START,
    still, sinks: sinks ?? (step === undefined ? 0.45 : 0.14), pushes,
    low: { hips: { y: -dips, z: -(step === undefined ? 0.8 * dips : 0.054) }, chest: { z: 0.11 - 0.3 * dips } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    ...(step === undefined ? {} : { step }),
  });
}
export namespace jumpWay {
  /** A jump, in legs of the person. */
  export interface IJump extends Omit<AutoMovieMotionJump.IJump, "id" | "location" | "from" | "until" | "body" | "stood" | "still" | "sinks" | "pushes" | "low" | "absorbed"> {
    /** When it begins. The begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;
    readonly still?: number;
    readonly sinks?: number;
    readonly pushes?: number;
    readonly dips?: number;
  }

  export const top = jumpTop;
}
