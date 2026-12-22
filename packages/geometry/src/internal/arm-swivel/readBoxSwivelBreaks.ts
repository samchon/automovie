import type {
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { prepareToRigAngle } from "../joint-rom/prepareToRigAngle";
import type { ISwivelJointRead } from "../kinematics/swivel-readings/ISwivelJointRead";
import type { SwivelReadingAxis } from "../kinematics/swivel-readings/SwivelReadingAxis";
import type { IJointSwivelBreaks } from "./IJointSwivelBreaks";
import { readAxisSwivelBreaks } from "./readAxisSwivelBreaks";
import { readTurningSwivels } from "./readTurningSwivels";

/**
 * Read the swivels where a three-angle box's admission may change.
 *
 * A limit that couples two axes is no sinusoid of the swivel, so a box that
 * declares one is left undecided over the whole turn.
 */
export function readBoxSwivelBreaks(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  reading: Record<SwivelReadingAxis, ISwivelJointRead>,
  axes: readonly SwivelReadingAxis[],
): IJointSwivelBreaks {
  const coupled: boolean =
    (constraint.swingDeg ?? null) !== null ||
    (constraint.abductionFlexed ?? null) !== null ||
    (constraint.twistFlexed ?? null) !== null;
  return {
    breaks: coupled
      ? [{ from: 0, to: 360, bound: null }]
      : axes.flatMap((axis) => {
          const { min, max } = constraint[axis] ?? { min: 0, max: 0 };
          const toRig = prepareToRigAngle(frame?.[axis]);
          return readAxisSwivelBreaks(reading[axis], [
            toRig(min - ROM_TOLERANCE)!,
            toRig(max + ROM_TOLERANCE)!,
          ]);
        }),
    turning: () => axes.flatMap((axis) => readTurningSwivels(reading[axis])),
  };
}
