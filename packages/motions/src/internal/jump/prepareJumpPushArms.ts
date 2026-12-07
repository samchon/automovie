import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

import type { IJumpPushArmsArms } from "./IJumpPushArmsArms";
import type { IJumpPushArmsScope } from "./IJumpPushArmsScope";
import { prepareJumpPushArm } from "./prepareJumpPushArm";

/**
 * A jump push's arm tracks (`jumpPush`): each upper arm from its entered
 * flexion and rate to the take-off swing, and each elbow's gap from the jump's
 * elbow rule faded with its rate to none at the take-off, read from the push's
 * entry.
 * Parameter scope: What the push builds its arm tracks from.
 * Returns: The arm readers.
 */
export function prepareJumpPushArms(scope: IJumpPushArmsScope): IJumpPushArmsArms {
  const { entry }: IJumpPushArmsScope = scope;
  const joints: IAutoMovieMotionHumanEntryState["posture"]["joints"] =
    entry.posture.joints;
  const rates: IAutoMovieMotionHumanEntryState["velocity"]["joints"] =
    entry.velocity.joints;
  return {
    left: prepareJumpPushArm(
      joints.leftUpperArm?.[0] ?? 0,
      rates[AutoMovieEngineBoneIndex.leftUpperArm]?.[0] ?? 0,
      joints.leftLowerArm?.[0],
      rates[AutoMovieEngineBoneIndex.leftLowerArm]?.[0] ?? 0,
    ),
    right: prepareJumpPushArm(
      joints.rightUpperArm?.[0] ?? 0,
      rates[AutoMovieEngineBoneIndex.rightUpperArm]?.[0] ?? 0,
      joints.rightLowerArm?.[0],
      rates[AutoMovieEngineBoneIndex.rightLowerArm]?.[0] ?? 0,
    ),
  };
}
