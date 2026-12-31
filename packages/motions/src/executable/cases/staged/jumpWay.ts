import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";

/** `AutoMovieMotionJump` for the person `a` while the hands do something else: the act `goes`. */
export function jumpWay({ from = STAGE_START, still = 0.3, low = { hips: { y: -0.215, z: -0.172 }, chest: { z: 0.0455 } }, sinks = 0.45, pushes = 0.3, step, ...jump }: jumpWay.IJump): IAutoMovieStagingGroup {
  return AutoMovieMotionJump.jump({
    ...jump, id: "goes", location: here(), from, body: "a", stood: STAGE_START,
    still, sinks, pushes, low,
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    absorbs: 0.3, stands: 0.5,
    ...(step === undefined ? {} : { step: { ...step, loads: 0.35, passes: 0.18, plants: 0.17, lift: 0.11, landingShare: 0.45, airBends: { hip: 90, knee: 90 } } }),
  });
}
export namespace jumpWay {
  /** A jump, in legs of the person. */
  export interface IJump extends Omit<AutoMovieMotionJump.IJump, "id" | "location" | "from" | "until" | "body" | "stood" | "still" | "sinks" | "pushes" | "low" | "absorbed" | "absorbs" | "stands" | "step"> {
    /** When it begins. The begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;
    readonly still?: number;
    readonly sinks?: number;
    readonly pushes?: number;
    readonly low?: AutoMovieMotionJump.IPose;
    readonly step?: { readonly free: AutoMovieBodySide; readonly z: number };
  }
}
