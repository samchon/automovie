import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { fightCourse } from "../../../internal/fight/fightCourse";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { GROUND_TOP } from "./GROUND_TOP";

/**
 * The person `a` steps into a fighting stance and strikes out of it, while a blow of its own says
 * what the striking end does: the act `goes`, whose moments are the beats of `fightCourse`.
 */
export function fightWay({ lead, ...blow }: fightWay.IWay): IAutoMovieStagingGroup {
  return AutoMovieMotionPassage.course({ ...fightCourse({ body: "a", stood: STAGE_START, ground: GROUND_TOP, lead, blow }), id: "goes", location: here(), from: STAGE_START });
}
export namespace fightWay {
  /** How the body goes with a blow. */
  export interface IWay extends fightCourse.IStruck {
    /** The foot that is ahead in the stance. */
    readonly lead: AutoMovieBodySide;
  }
}
