import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { addOutwardIntervals } from "../outward-interval/addOutwardIntervals";
import { divideOutwardIntervals } from "../outward-interval/divideOutwardIntervals";
import { encloseOutwardInterval } from "../outward-interval/encloseOutwardInterval";
import { multiplyOutwardIntervals } from "../outward-interval/multiplyOutwardIntervals";
import { pointOutwardInterval } from "../outward-interval/pointOutwardInterval";
import { subtractOutwardIntervals } from "../outward-interval/subtractOutwardIntervals";
import { periodicCubicAllowance } from "./periodicCubicAllowance";

/**
 * Enclose the real cubic backbone over its complete rounded cell.
 *
 * In t=l+w_u its power coefficients are p0, w_p'(l), w^2*(A+3_l_D/H),
 * w^3_D/H. Their Bernstein coefficients are p0, p0+p1/3, p0+2_p1/3+p2/3, and
 * p0+p1+p2+p3. Each conversion is outward, so the control hull encloses P.
 */
export function enclosePeriodicCubicSpan(
  y: number,
  slope: number,
  a: number,
  delta: number,
  divisor: number,
  domain: IOutwardInterval,
): IOutwardInterval {
  for (const value of [y, slope, a, delta, divisor])
    pointOutwardInterval(value);
  if (divisor <= 0) throw new Error("literal cubic divisor is not positive");

  // This is a literal constant expression, not an assumed flat control net.
  if (slope === 0 && a === 0 && delta === 0) return pointOutwardInterval(y);
  const l: IOutwardInterval = pointOutwardInterval(domain[0]);
  const w: IOutwardInterval = subtractOutwardIntervals(
    pointOutwardInterval(domain[1]),
    l,
  );
  const c: IOutwardInterval = divideOutwardIntervals(
    pointOutwardInterval(delta),
    pointOutwardInterval(divisor),
  );
  const p0: IOutwardInterval = addOutwardIntervals(
    pointOutwardInterval(y),
    multiplyOutwardIntervals(
      l,
      addOutwardIntervals(
        pointOutwardInterval(slope),
        multiplyOutwardIntervals(
          l,
          addOutwardIntervals(
            pointOutwardInterval(a),
            multiplyOutwardIntervals(l, c),
          ),
        ),
      ),
    ),
  );
  const p1: IOutwardInterval = multiplyOutwardIntervals(
    w,
    addOutwardIntervals(
      pointOutwardInterval(slope),
      multiplyOutwardIntervals(
        l,
        addOutwardIntervals(
          pointOutwardInterval(2 * a),
          multiplyOutwardIntervals(
            pointOutwardInterval(3),
            multiplyOutwardIntervals(l, c),
          ),
        ),
      ),
    ),
  );
  const w2: IOutwardInterval = multiplyOutwardIntervals(w, w);
  const p2: IOutwardInterval = multiplyOutwardIntervals(
    w2,
    addOutwardIntervals(
      pointOutwardInterval(a),
      multiplyOutwardIntervals(
        pointOutwardInterval(3),
        multiplyOutwardIntervals(l, c),
      ),
    ),
  );
  const p3: IOutwardInterval = multiplyOutwardIntervals(
    multiplyOutwardIntervals(w2, w),
    c,
  );
  const controls: IOutwardInterval[] = [
    p0,
    addOutwardIntervals(p0, divideOutwardIntervals(p1, pointOutwardInterval(3))),
    addOutwardIntervals(
      addOutwardIntervals(
        p0,
        divideOutwardIntervals(
          multiplyOutwardIntervals(pointOutwardInterval(2), p1),
          pointOutwardInterval(3),
        ),
      ),
      divideOutwardIntervals(p2, pointOutwardInterval(3)),
    ),
    addOutwardIntervals(
      addOutwardIntervals(addOutwardIntervals(p0, p1), p2),
      p3,
    ),
  ];
  const error: number = periodicCubicAllowance(
    y,
    slope,
    a,
    delta,
    divisor,
    Math.max(Math.abs(domain[0]), Math.abs(domain[1])),
  );
  return encloseOutwardInterval(
    adjacentFloat64(
      Math.min(...controls.map((control: IOutwardInterval): number => control[0])) - error,
      false,
    ),
    adjacentFloat64(
      Math.max(...controls.map((control: IOutwardInterval): number => control[1])) + error,
      true,
    ),
  );
}
