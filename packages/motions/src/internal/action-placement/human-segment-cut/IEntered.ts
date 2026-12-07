import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import type { IBefore as IHumanSegmentCutBefore } from "./IBefore";
import type { IPrevious as IHumanSegmentCutPrevious } from "./IPrevious";

/**
 * An entry to admit: the person, their previous action and its schedule entry,
 * the action entered, its second and the cuts it accepts.
 */
export interface IEntered {
  subject: string;
  previous: IHumanSegmentCutPrevious | undefined;
  before: IHumanSegmentCutBefore | undefined;
  name: AutoMovieMotionHumanActionKey;
  start: number;
  accepts: IAutoMovieMotionHumanPreparedCuts;
  family: AutoMovieMotionHumanActionKey;
}
