import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmPlayedWritten } from "../../../arm-contact-playback/prepareHumanArmPlayedWritten";

/**
 * A posture with the planned arms written as joints at a second.
 *
 * @param sides The moving hands.
 * @param arms Each arm's trajectory, in the hands' order.
 * @returns For the posture before the arms and the second, the posture.
 */
export function prepareWritten(
  sides: readonly AutoMovieHumanSide[],
  arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  // Each hand with its arm's trajectory.
  const played: {
    write: ReturnType<typeof prepareHumanArmPlayedWritten>;
    arm: IAutoMovieMotionHumanArmTrajectory.Played;
  }[] = sides.map((side: AutoMovieHumanSide, k: number) => ({
    write: prepareHumanArmPlayedWritten(side),
    arm: arms[k]!,
  }));
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    // Each planned arm, its hand's fingers as the plan plays them
    // (`humanArmPlayedWritten`).
    let out: IAutoMovieMotionHumanPosture = posture;
    for (const { write, arm } of played) {
      const at: IAutoMovieMotionHumanArmTrajectory.IPlayed = arm(t);
      out = write(out, at, at.digits);
    }
    return out;
  };
}
