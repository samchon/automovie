import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { IPhysicalIcpControllerMotionAxesResult } from "./IPhysicalIcpControllerMotionAxesResult";

/**
 * Carry diag(along, across) from the motion frame to the caller's frame.
 *
 * Computes R diag R^T with R's columns the motion axes; at rest the across
 * value applies both ways (`transformFromDynamicsFrame` l.38-57,
 * `transformValues` l.113-124).
 */
export function fromPhysicalIcpControllerMotion(
  axes: IPhysicalIcpControllerMotionAxesResult | undefined,
  along: number,
  across: number,
): AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix {
  if (axes === undefined)
    return [
      [across, 0.0],
      [0.0, across],
    ];
  const { x, y } = axes;
  return [
    [
      along * x.x * x.x + across * y.x * y.x,
      along * x.x * x.y + across * y.x * y.y,
    ],
    [
      along * x.y * x.x + across * y.y * y.x,
      along * x.y * x.y + across * y.y * y.y,
    ],
  ];
}
