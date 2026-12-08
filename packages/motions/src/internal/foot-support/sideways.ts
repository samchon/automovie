import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_FOOT_RELAX_ROLL_LEAST } from "./HUMAN_FOOT_RELAX_ROLL_LEAST";
import { HUMAN_FOOT_RELAX_ROLL_MOST } from "./HUMAN_FOOT_RELAX_ROLL_MOST";

/**
 * How far a foot must roll past the roll asked of it so the ankle stays within
 * its range: the shank's lean across the foot from the vertical, the hip over
 * the ankle, less the ankle's own roll range (`AutoMovieEngineDefaultHumanoidRom`'s foot
 * abduction), signed as `humanFootRoll`.
 * Parameter hip: The hip joint, world metres.
 * Parameter ankle: The ankle joint, world metres.
 * Parameter heading: The foot's heading, degrees.
 * Parameter asked: The roll the placement asks, degrees.
 * Returns: Degrees to add to the roll; zero within the range.
 */
export function sideways(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  heading: number,
  asked: number,
): number {
  const yaw: number = (heading * Math.PI) / 180;
  // The foot's lateral axis on the floor (`humanFootHeading` reads its
  // heading off that axis: +X at rest).
  const across: number =
    (hip.x - ankle.x) * Math.cos(yaw) - (hip.z - ankle.z) * Math.sin(yaw);
  const up: number = hip.y - ankle.y;
  if (up <= 1e-9) return 0;
  // A shank leaning toward +X asks the foot's -X border up: the roll that
  // lays the sole square to the shank is minus the lean.
  const square: number = -(Math.atan2(across, up) * 180) / Math.PI;
  const demand: number = square - asked;
  return demand > HUMAN_FOOT_RELAX_ROLL_MOST
    ? demand - HUMAN_FOOT_RELAX_ROLL_MOST
    : demand < HUMAN_FOOT_RELAX_ROLL_LEAST
      ? demand - HUMAN_FOOT_RELAX_ROLL_LEAST
      : 0;
}
