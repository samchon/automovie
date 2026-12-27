import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";

/** `AutoMovieMotionJump` for the person `a` while the hands do something else: the act `goes`. */
export function jumpWay({ from = STAGE_START, still = STILL, dips = 0.215, sinks, pushes = PUSHES, step, ...jump }: jumpWay.IJump): IAutoMovieStagingGroup {
  return AutoMovieMotionJump.jump({
    ...jump, id: "goes", location: here(), from, body: "a", stood: STAGE_START,
    still, sinks: sinks ?? (step === undefined ? SINKS : 0.14), pushes,
    low: { hips: { y: -dips, z: -(step === undefined ? 0.8 * dips : 0.054) }, chest: { z: 0.11 - 0.3 * dips } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    absorbs: 0.3, stands: 0.5,
    ...(step === undefined ? {} : { step: { ...step, loads: 0.35, passes: 0.18, plants: 0.17, lift: 0.11, airBends: { hip: 90, knee: 90 } } }),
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
    readonly dips?: number;
    readonly step?: { readonly free: AutoMovieBodySide; readonly z: number };
  }

  /** Seconds until the highest place of a jump off both feet with the usual times. */
  export function top(flight: number): number {
    return STILL + SINKS + PUSHES + flight / 2;
  }
}

/** Seconds of standing, of the way down and of the push of a jump off both feet. */
const STILL: number = 0.3;
const SINKS: number = 0.45;
const PUSHES: number = 0.3;
