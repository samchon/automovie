import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { jumpTop } from "../../../internal/locomotion/jumpTop";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";

/** `AutoMovieMotionJump` for the person `a` while the hands do something else: the act `goes`. */
export function jumpWay({ from = STAGE_START, ...jump }: jumpWay.IJump): IAutoMovieStagingGroup {
  return AutoMovieMotionJump.jump({ ...jump, id: "goes", location: here(), from, body: "a", stood: STAGE_START });
}
export namespace jumpWay {
  /** A jump, in legs of the person. */
  export interface IJump extends Omit<AutoMovieMotionJump.IJump, "id" | "location" | "from" | "until" | "body" | "stood"> {
    /** When it begins. The begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;
  }

  export const top = jumpTop;
}
