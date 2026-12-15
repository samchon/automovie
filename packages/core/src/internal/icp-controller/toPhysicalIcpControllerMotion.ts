import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { IPhysicalIcpControllerMotionAxesResult } from "./IPhysicalIcpControllerMotionAxesResult";
import { PHYSICAL_ICP_CONTROLLER_IDENTITY } from "./PHYSICAL_ICP_CONTROLLER_IDENTITY";

/**
 * Read the rotation R^T from the caller's frame into the motion frame.
 *
 * The identity at rest (`getTransformToDynamicsFrame` l.59-76).
 */
export function toPhysicalIcpControllerMotion(
  axes: IPhysicalIcpControllerMotionAxesResult | undefined,
): AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix {
  if (axes === undefined) return PHYSICAL_ICP_CONTROLLER_IDENTITY;
  const { x, y } = axes;
  return [
    [x.x, x.y],
    [y.x, y.y],
  ];
}
