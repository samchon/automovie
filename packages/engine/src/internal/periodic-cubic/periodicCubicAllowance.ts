import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { addOutwardIntervals } from "../outward-interval/addOutwardIntervals";
import { divideOutwardIntervals } from "../outward-interval/divideOutwardIntervals";
import { multiplyOutwardIntervals } from "../outward-interval/multiplyOutwardIntervals";
import { pointOutwardInterval } from "../outward-interval/pointOutwardInterval";

/**
 * Bound the value reader's seven remaining rounded operations.
 *
 * gamma7_Q bounds their relative errors, Q=|y|+T(|s|+T(|A|+T|D|/H)); each
 * also adds at most eta underflow. Downstream weights sum to
 * T^2/H+2_T^2+2*T+2, enlarged by 1/(1-7u). Bound arithmetic is outward;
 * y,s,A,D,H are this reader's actual binary64 data.
 */
export function periodicCubicAllowance(
  y: number,
  slope: number,
  a: number,
  delta: number,
  divisor: number,
  extent: number,
): number {
  const t: IOutwardInterval = pointOutwardInterval(extent);
  const t2: IOutwardInterval = multiplyOutwardIntervals(t, t);
  const denominator: IOutwardInterval = pointOutwardInterval(
    1 - 7 * (Number.EPSILON / 2),
  );
  const gamma: IOutwardInterval = divideOutwardIntervals(
    pointOutwardInterval(7 * (Number.EPSILON / 2)),
    denominator,
  );
  const q: IOutwardInterval = addOutwardIntervals(
    pointOutwardInterval(Math.abs(y)),
    multiplyOutwardIntervals(
      t,
      addOutwardIntervals(
        pointOutwardInterval(Math.abs(slope)),
        multiplyOutwardIntervals(
          t,
          addOutwardIntervals(
            pointOutwardInterval(Math.abs(a)),
            divideOutwardIntervals(
              multiplyOutwardIntervals(t, pointOutwardInterval(Math.abs(delta))),
              pointOutwardInterval(divisor),
            ),
          ),
        ),
      ),
    ),
  );
  const weight: IOutwardInterval = addOutwardIntervals(
    addOutwardIntervals(
      divideOutwardIntervals(t2, pointOutwardInterval(divisor)),
      multiplyOutwardIntervals(pointOutwardInterval(2), t2),
    ),
    addOutwardIntervals(
      multiplyOutwardIntervals(pointOutwardInterval(2), t),
      pointOutwardInterval(2),
    ),
  );
  return addOutwardIntervals(
    multiplyOutwardIntervals(gamma, q),
    divideOutwardIntervals(
      multiplyOutwardIntervals(pointOutwardInterval(Number.MIN_VALUE), weight),
      denominator,
    ),
  )[1];
}
