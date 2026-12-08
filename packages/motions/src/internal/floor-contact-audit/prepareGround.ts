import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanGroundClearance } from "../law/prepareHumanGroundClearance";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import { prepareHumanGroundFrame } from "./prepareHumanGroundFrame";

/** Only a ground support supplies a floor plane. */
export function prepareGround(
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
