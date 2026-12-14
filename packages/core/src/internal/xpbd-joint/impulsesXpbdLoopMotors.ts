import type { IAutoMovieVector3 } from "@automovie/interface";

import { add as addVector3 } from "../vectors/vector3/add";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import type { IXpbdLoopMotorsImpulse } from "./IXpbdLoopMotorsImpulse";

/**
 * Read the attachment impulse and the summed motor angular impulse from
 * unknowns `x`.
 */
export function impulsesXpbdLoopMotors(
  rows: readonly IXpbdLoopMotorRow[],
  x: readonly number[],
): IXpbdLoopMotorsImpulse {
  let angular: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  rows.forEach((row: IXpbdLoopMotorRow, index: number): void => {
    angular = addVector3(
      angular,
      scaleVector3(row.axis, x[3 + index]!),
    );
  });
  return { point: { x: x[0]!, y: x[1]!, z: x[2]! }, angular };
}
