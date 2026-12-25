import { powBinary64 } from "../../binary64/binary64Operations";
import { productGjkUpper } from "./productGjkUpper";
import { sumGjkUpper } from "./sumGjkUpper";

const FILTER_MIN: number = powBinary64(2, -450);
const FILTER_MAX: number = powBinary64(2, 450);
const FILTER_EPS: number = 16 * Number.EPSILON;

/**
 * Single-pass exact support probe over packed `[x0, y0, z0, ...]` coordinates
 * writing `[bx, by, bz, maximum]` into `out` with zero heap allocations.
 *
 * Pass 1 finds the first winning vertex in nearest-rounded binary64 order and
 * simultaneously tracks the tightest Rump (2012) section 4 upper bound across
 * all other vertices (`runnerUpUpper`). When `runnerUpUpper < maximum` and all
 * magnitudes stayed in the normal exponent range, Pass 2 is skipped completely.
 *
 * The bound of a projection is `FILTER_EPS` of its absolute-product sum M. With
 * u = 2^-53, stepping each product perturbs their sum by at most 3uM in the
 * admitted range, and each of the four sums of the two evaluations by at most
 * 4uM, the directed steps included. The final rounded comparison still has over
 * 10uM of slack. The lower magnitude guard absorbs subnormal product errors.
 * https://www.tuhh.de/ti3/paper/rump/Ru11alt.pdf
 */
export function probeGjkExactScalar(
  coords: Float64Array,
  dx: number,
  dy: number,
  dz: number,
  out: Float64Array,
): void {
  const len: number = coords.length;

  if (len === 3) {
    const vx: number = coords[0]!;
    const vy: number = coords[1]!;
    const vz: number = coords[2]!;
    out[0] = vx;
    out[1] = vy;
    out[2] = vz;
    out[3] = sumGjkUpper(
      sumGjkUpper(
        productGjkUpper(vx, dx, vx * dx),
        productGjkUpper(vy, dy, vy * dy),
      ),
      productGjkUpper(vz, dz, vz * dz),
    );
    return;
  }

  let bestIdx: number = 0;
  let estimate: number = -Infinity;
  let bestPx: number = coords[0]! * dx;
  let bestPy: number = coords[1]! * dy;
  let bestPz: number = coords[2]! * dz;
  let bestMag: number = Math.abs(bestPx) + Math.abs(bestPy) + Math.abs(bestPz);
  let runnerUpUpper: number = -Infinity;
  let needPass2: boolean = false;

  for (let o: number = 0; o < len; o += 3) {
    const px: number = coords[o]! * dx;
    const py: number = coords[o + 1]! * dy;
    const pz: number = coords[o + 2]! * dz;
    const projection: number = px + py + pz;
    const magnitude: number = Math.abs(px) + Math.abs(py) + Math.abs(pz);
    const outOfRange: boolean = !(
      magnitude === 0 ||
      (magnitude >= FILTER_MIN && magnitude <= FILTER_MAX)
    );
    if (projection > estimate) {
      if (o > 0) {
        const prevUpper: number = estimate + bestMag * FILTER_EPS;
        if (prevUpper > runnerUpUpper) runnerUpUpper = prevUpper;
      }
      estimate = projection;
      bestIdx = o;
      bestPx = px;
      bestPy = py;
      bestPz = pz;
      bestMag = magnitude;
      if (outOfRange) needPass2 = true;
    } else {
      if (outOfRange) {
        needPass2 = true;
      } else {
        const upperEst: number = projection + magnitude * FILTER_EPS;
        if (upperEst > runnerUpUpper) runnerUpUpper = upperEst;
      }
    }
  }

  const bvx: number = coords[bestIdx]!;
  const bvy: number = coords[bestIdx + 1]!;
  const bvz: number = coords[bestIdx + 2]!;
  let maximum: number = sumGjkUpper(
    sumGjkUpper(
      productGjkUpper(bvx, dx, bestPx),
      productGjkUpper(bvy, dy, bestPy),
    ),
    productGjkUpper(bvz, dz, bestPz),
  );

  if (needPass2 || !(runnerUpUpper < maximum)) {
    for (let o: number = 0; o < len; o += 3) {
      if (o === bestIdx) continue;
      const vx: number = coords[o]!;
      const vy: number = coords[o + 1]!;
      const vz: number = coords[o + 2]!;
      const px: number = vx * dx;
      const py: number = vy * dy;
      const pz: number = vz * dz;
      const projection: number = px + py + pz;
      if (projection < maximum) {
        const magnitude: number = Math.abs(px) + Math.abs(py) + Math.abs(pz);
        if (
          (magnitude === 0 ||
            (magnitude >= FILTER_MIN && magnitude <= FILTER_MAX)) &&
          projection + magnitude * FILTER_EPS < maximum
        )
          continue;
      }
      maximum = Math.max(
        maximum,
        sumGjkUpper(
          sumGjkUpper(
            productGjkUpper(vx, dx, px),
            productGjkUpper(vy, dy, py),
          ),
          productGjkUpper(vz, dz, pz),
        ),
      );
    }
  }

  out[0] = bvx;
  out[1] = bvy;
  out[2] = bvz;
  out[3] = maximum;
}
