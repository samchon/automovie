import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { boundFaults } from "./boundFaults";
import { restartCubic } from "./restartCubic";

/**
 * Find where the swing of a ball goes beyond its measured border.
 *
 * It is counted in degrees beyond the greatest angle at the same azimuth, and told as the share
 * of the way to the border that is too much.
 *
 * @param stretch The values `x` and `y` of the swing.
 * @param allowance Degrees by which the border may be passed.
 */
export function borderFaults(
  ball: IAutoMovieRigJointBall,
  stretch: IJointStretch,
  allowance: number,
): readonly IFault[] {
  const roomAt = ([x, y]: readonly number[]): Room.IBorderRoom => Room.borderAround(ball, x!, y!, 0)!;
  return boundFaults(
    stretch,
    { least: -Infinity, most: 0, tolerance: allowance, unit: "deg" },
    (values): number => {
      const { angle, most } = roomAt(values);
      return angle.most - most.least;
    },
  ).map((fault: IFault): IFault => {
    const { most } = roomAt(
      stretch.curves.map(
        (curve: Float64Array): number =>
          restartCubic(curve, fault.worst - stretch.start)[0]!,
      ),
    );
    return {
      ...fault,
      remains: { value: fault.remains.value / most.least, unit: "share" },
    };
  });
}
