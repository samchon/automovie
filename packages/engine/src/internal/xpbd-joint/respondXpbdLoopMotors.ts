import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import type { IXpbdLoopMotorsChange } from "./IXpbdLoopMotorsChange";
import type { IXpbdLoopMotorsImpulse } from "./IXpbdLoopMotorsImpulse";
import type { IXpbdLoopMotorsPair } from "./IXpbdLoopMotorsPair";
import { changeXpbdLoopMotors } from "./changeXpbdLoopMotors";
import { impulsesXpbdLoopMotors } from "./impulsesXpbdLoopMotors";

/**
 * The change of the measured velocities under unknowns `x`: the attachment
 * impulse on the child at its anchor, opposite on the parent, then one
 * angular impulse per axis.
 */
export function respondXpbdLoopMotors(
  pair: IXpbdLoopMotorsPair,
  rows: readonly IXpbdLoopMotorRow[],
  x: readonly number[],
): number[] {
  const impulse: IXpbdLoopMotorsImpulse = impulsesXpbdLoopMotors(rows, x);
  const c: IXpbdLoopMotorsChange = changeXpbdLoopMotors(
    pair.child,
    pair.armC,
    impulse,
    1,
  );
  const q: IXpbdLoopMotorsChange = changeXpbdLoopMotors(
    pair.parent,
    pair.armP,
    impulse,
    -1,
  );
  const du: IAutoMovieVector3 = subtractVector3(c.linear, q.linear);
  const dw: IAutoMovieVector3 = subtractVector3(c.angular, q.angular);
  return [
    du.x,
    du.y,
    du.z,
    ...rows.map((row: IXpbdLoopMotorRow): number =>
      dotVector3(dw, row.axis),
    ),
  ];
}
