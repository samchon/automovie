import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { motionMannerTime } from "../phase-clock/motionMannerTime";
import type { IForm as IMartialArtStanceFormsForm } from "./martial-art-stance-forms/IForm";

/**
 * A stance form's timetable: the lead step in (`ready`), the forward transfer
 * (`stroke`), the back transfer (`strokeEnd`), the held second stance (`relax`)
 * and the step back, each span the form's own (`MartialArtStanceForms.FORM`),
 * scaled by the manner.
 * Parameter form: The form's blocking: its step and transfer seconds.
 * Parameter hold: Seconds the second stance is held.
 * Parameter manner: The manner's timing.
 * Returns: The phrase clock.
 */
export function martialArtStanceClock(
  form: Pick<IMartialArtStanceFormsForm, "step" | "shift">,
  hold: number,
  manner: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  return motionMannerTime(
    motionClockPhrase({
      prepare: form.step,
      attack: form.shift[0],
      follow: form.shift[1],
      hold,
      retract: form.step,
    }),
    manner,
  );
}
