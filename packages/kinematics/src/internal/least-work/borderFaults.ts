import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations as Room,
} from "@automovie/geometry";
import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { boundFaults } from "./boundFaults";

/**
 * Find where the swing of a ball goes beyond its measured border.
 *
 * It is counted in degrees beyond the greatest angle at the same azimuth, and told as the share
 * of the way to the border that is too much.
 *
 * @param stretch The values `x` and `y` of the swing.
 * @param allowance Degrees by which the border may be passed.
 * @param shortest Length below which a part is not cut any more, seconds.
 */
export function borderFaults(
  ball: IAutoMovieRigJointBall,
  stretch: IJointStretch,
  allowance: number,
  shortest: number,
): readonly IFault[] {
  const beyond = (
    [x, y]: readonly IAutoMovieRigRange[],
  ): IAutoMovieRigRange & { readonly border: number } => {
    const reach: number = AutoMovieGeometryMath.hypot(x!.most - x!.least, y!.most - y!.least) /
      2;
    const { angle, most }: Room.IBorderRoom = Room.borderAround(
      ball,
      (x!.least + x!.most) / 2,
      (y!.least + y!.most) / 2,
      reach,
    )!;
    return {
      least: angle.least - most.most,
      most: angle.most - most.least,
      border: most.least,
    };
  };
  return boundFaults(stretch, { least: -Infinity, most: 0, tolerance: allowance, unit: "deg" }, shortest, beyond).map(
    (fault: IFault): IFault => {
      const { border } = beyond(
        stretch.curves.map((curve: Float64Array): IAutoMovieRigRange => {
          const second: number = fault.worst - stretch.start;
          const value: number = curve[0]! + second * (curve[1]! + second * (curve[2]! + second * curve[3]!));
          return { least: value, most: value };
        }),
      );
      return {
        ...fault,
        remains: { value: fault.remains.value / border, unit: "share" },
      };
    },
  );
}
