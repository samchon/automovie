import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { motionTrajectoryRatio } from "./motionTrajectoryRatio";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Project one component without prematurely rounding the product to zero or
 * infinity.
 */
export function prepareGradedComponent(
  component: number,
  span: number,
): (along: number) => number {
  if (component === 0) return (): number => 0;
  const size: number = Math.abs(component);
  const sign: number = Math.sign(component);
  return (along: number): number => {
    if (along === 0) return 0;
    const product: number = component * along;
    const magnitude: number = Math.abs(product);
    // Below the least normal value an intermediate product loses significand bits.
    if (magnitude >= powBinary64(2, -1022) && Math.abs(magnitude) !== Infinity)
      return product / span;
    return sign * motionTrajectoryRatio(size, along, span);
  };
}
