import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmSetup } from "../../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareHumanArmCoordinateBoxes } from "../../arm-trajectory/prepareHumanArmCoordinateBoxes";
import { prepareBoundedHumanArmKnotRates } from "../../arm-trajectory/timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../../arm-trajectory/timing/prepareHumanArmContinuousDuration";
import { prepareHumanArmTrajectoryPlayback } from "../../arm-trajectory/timing/prepareHumanArmTrajectoryPlayback";

/**
 * Fit and time a forearm insertion in the same shoulder chart used for
 * transport. Use the range-projected derivatives for both the continuous
 * extrema and the displayed arm. The remaining joints follow the trunk
 * and finger curves independently.
 */
export function prepareHumanCuffArmCurve(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (times: readonly number[], poses: readonly Joints[]) => {
  duration: number;
  read: ReturnType<typeof prepareHumanArmTrajectoryPlayback>;
} {
  const setup = prepareHumanArmSetup(body, side);
  const encode = prepareEncodeHumanArm(setup);
  const boxes = prepareHumanArmCoordinateBoxes(setup);
  const free = setup.free.flatMap((moves, axis) => moves ? [axis] : []);
  const { upper, lower, hand } = setup.bones;
  return (times, poses) => {
    const path = poses.map((joints) =>
      encode({
        upper: joints[upper] ?? [0, 0, 0],
        lower: joints[lower] ?? [0, 0, 0],
        hand: joints[hand] ?? [0, 0, 0],
      }),
    );
    const first = path[0]!;
    const last = path.at(-1)!;
    const rates = prepareBoundedHumanArmKnotRates({
      times, n: times.length, open: false, free: [free],
      bounds: [boxes(first, last)], rest: [first], back: [last],
    })([path]);
    return {
      duration: prepareHumanArmContinuousDuration({ times }, () => rates)([
        path,
      ]),
      read: prepareHumanArmTrajectoryPlayback([setup], times, [path], 0, rates),
    };
  };
}

type Joints = IAutoMovieMotionHumanPosture["joints"];
