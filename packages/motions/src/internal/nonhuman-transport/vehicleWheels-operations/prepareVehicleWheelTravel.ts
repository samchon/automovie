import type { IAutoMovieJoint } from "@automovie/interface";

/**
 * Prepare a one-degree-of-freedom joint's value for an unwrapped angle: a
 * continuous joint takes it as it is; a revolute joint whose range spans a
 * whole turn, as an affordance-lowered road wheel's does, takes it wrapped
 * into that turn from its lower bound.
 */
export function prepareVehicleWheelTravel(
  joint: IAutoMovieJoint,
): (degrees: number) => number {
  if (joint.type !== "revolute") return (degrees: number): number => degrees;
  const { min, max } = joint.limit;
  if (max - min < 360) return (degrees: number): number => degrees;
  return (degrees: number): number => {
    const wrapped: number = (((degrees - min) % 360) + 360) % 360;
    return min + wrapped;
  };
}
