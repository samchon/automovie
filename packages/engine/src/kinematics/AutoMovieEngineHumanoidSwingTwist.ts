import { HUMANOID_SWING_TWIST } from "../internal/kinematics/swing-twist/HUMANOID_SWING_TWIST";
import type { IDefaultSwingTwistFrame } from "../internal/kinematics/swing-twist/IDefaultSwingTwistFrame";

/**
 * The humanoid tables' own frame of every bone whose default constraint gates
 * it by swing and twist, at the bone's `AutoMovieEngineBoneIndex`. Each region
 * is prepared on first read. Other bones have no entry.
 */
export const AutoMovieEngineHumanoidSwingTwist: readonly (
  | IDefaultSwingTwistFrame
  | undefined
)[] = HUMANOID_SWING_TWIST;
