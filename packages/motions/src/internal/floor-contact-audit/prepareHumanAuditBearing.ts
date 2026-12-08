import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IHumanAuditBearing } from "./IHumanAuditBearing";
import { prepareGround } from "./prepareGround";
import { prepareHumanAuditWindowHold } from "./prepareHumanAuditWindowHold";

/** Read the support plane in its own frame for the whole bearing window. */
export function prepareHumanAuditBearing(
  motion: IAutoMovieMotionHumanAuditMotion,
  window: IAutoMovieMotionHumanAuditMotion.IWindow,
): IHumanAuditBearing {
  const { support }: IAutoMovieMotionHumanContactWindow = window.contact;
  return {
    start: window.start,
    end: window.end,
    holds: prepareHumanAuditWindowHold(motion, window),
    ground: prepareGround(support),
  };
}
