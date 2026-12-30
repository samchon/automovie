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
  return AutoMovieMotionPassage.course({ ...fightCourse({ body: "a", stood: STAGE_START, ground: GROUND_TOP, lead, stance: fightWay.STANCE, blow: { ...SWING, ...blow } }), id: "goes", location: here(), from: STAGE_START });
}
export namespace fightWay {
  /** How the body goes with a blow. What is not stated is that of a plain one. */
  export interface IWay extends Partial<Omit<fightCourse.IStruck, "drives" | "faces">>, Pick<fightCourse.IStruck, "drives" | "faces"> {
    /** The foot that is ahead in the stance. */
    readonly lead: AutoMovieBodySide;
  }

  /**
   * How a person who stands takes the stance. The mass goes from between the feet over the rear one
   * at `loads`, 0.6 s being about the least in which the two soles bear that way from rest to rest.
   */
  export const STANCE: fightCourse.IStance = { still: 0.3, loads: 0.6, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064 };
}

const SWING: Omit<fightCourse.IStruck, "drives" | "faces"> = {
  winds: 0.35, push: 0.107, sinks: 0.075, lowers: 0.075, settles: 0.5, kicks: null,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};
