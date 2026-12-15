import type { IHumanQuinticSegmentSegment } from "../../posture-curves/quintic/IHumanQuinticSegmentSegment";
import { humanQuinticSegmentPrepare } from "../../posture-curves/quintic/humanQuinticSegmentPrepare";

/** Build the same bounded quintic for grid admission and arbitrary playback. */
export function humanArmKnotSegment(
  positions: readonly (readonly number[])[],
  velocities: readonly (readonly number[])[],
  accelerations: readonly (readonly number[])[],
  k: number,
  seconds: number,
): IHumanQuinticSegmentSegment {
  return humanQuinticSegmentPrepare(
    {
      position: positions[k]!,
      velocity: velocities[k]!,
      acceleration: accelerations[k]!,
    },
    {
      position: positions[k + 1]!,
      velocity: velocities[k + 1]!,
      acceleration: accelerations[k + 1]!,
    },
    seconds,
  );
}
