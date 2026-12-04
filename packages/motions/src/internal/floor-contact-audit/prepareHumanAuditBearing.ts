import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanGroundClearance } from "../../law/internal/prepareHumanGroundClearance";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import type { IHumanAuditBearing } from "./IHumanAuditBearing";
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

/** Only a ground support supplies a floor plane. */
function prepareGround(
  support: IAutoMovieMotionHumanContactWindow.ISupport,
): HumanAuditFloor | null {
  if (support.kind !== "ground") return null;
  if (support.frame === undefined) return support.height ?? 0;
  const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
  return [
    {
      clearance: prepareHumanGroundClearance(frame),
      pose: AutoMovieEngineRigidTransform.prepareRelative(frame),
    },
  ];
}
