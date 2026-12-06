import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import { add as addVector3 } from "../vectors/vector3/add";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IXpbdLoopMotorsPair } from "./IXpbdLoopMotorsPair";

/**
 * The anchors' relative velocity (child minus parent) and each axis's
 * relative angular velocity.
 */
export function measureXpbdLoopMotors(pair: IXpbdLoopMotorsPair, rows: readonly IXpbdLoopMotorRow[]): number[] {
  const u: IAutoMovieVector3 = subtractVector3(
    pair.child.velocityAtPoint(
      addVector3(pair.child.center, pair.armC),
    ),
    pair.parent.velocityAtPoint(
      addVector3(pair.parent.center, pair.armP),
    ),
  );
  const omega: IAutoMovieVector3 = subtractVector3(
    pair.child.angularVelocity,
    pair.parent.angularVelocity,
  );
  return [
    u.x,
    u.y,
    u.z,
    ...rows.map((row: IXpbdLoopMotorRow): number =>
      dotVector3(omega, row.axis),
    ),
  ];
}
