import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanWalkPrint } from "./IHumanWalkPrint";
import { WALK_FOOT_PITCH_ROTATION as PITCH } from "../../internal/walk-foot-contacts/WALK_FOOT_PITCH_ROTATION";
import { levelWalkFootPitch as levelPitch } from "../../internal/walk-foot-contacts/levelWalkFootPitch";

/*
 * Rock about the print's own lateral axis. The flat gait keeps its existing
 * rotation arithmetic where the print has no separate support frame.
 */
export function prepareTurnedWalkFootRotation(print: IHumanWalkPrint): (pitch: number) => IAutoMovieQuaternion {
  const { yaw, rotation }: IHumanWalkPrint = print;
  return rotation === undefined
    ? (pitch: number): IAutoMovieQuaternion => levelPitch(yaw, pitch)
    : (pitch: number): IAutoMovieQuaternion =>
        pitch === 0
          ? rotation
          : AutoMovieEngineQuaternion.multiply(rotation, PITCH(pitch));
}
