import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import type { ILinkMaps } from "./ILinkMaps";
import type { ILinkRates } from "./ILinkRates";
import type { ISolidSize } from "./ISolidSize";
import type { MotionBox } from "./MotionBox";
import { longestImage } from "./longestImage";
import { matrixSize } from "./matrixSize";

/**
 * Greatest size of `u² (1 - u)² / 24` from 0 to 1: how far a curve leaves the cubic through
 * both of its ends and rates, for a fourth rate of 1 and a length of 1.
 */
const CUBIC: number = 1 / 384;

/** Greatest size of the rate of the same polynomial, which bounds the error of the rate. */
const CUBIC_RATE: number = Math.sqrt(3) / 216;

/** Greatest size of the second rate of the same polynomial. */
const CUBIC_CHANGE: number = 1 / 12;

/**
 * Widen a box so that a solid of a link stays in it over a section, with the greatest speed
 * and acceleration of its points and the turning speed of the link and its change.
 *
 * Every point of the solid moves on a curve whose cubic through both ends stays in the hull
 * of its four control points, which are maps of that point. The derivatives of the link's
 * frame bound how far the curve leaves the cubic, the line between both ends and the ends
 * themselves. All three bounds hold, so the least counts. A ball adds its radius to the way
 * of its centre, since it reaches as far in every direction however the link turns.
 *
 * @param rates Bounds of the derivatives of the link's frame over the section, or `null`
 *   when it has no length.
 * @param boxesOnly When true, update only `box.least` and `box.most` and skip speed, turn,
 *   acceleration and spin bounds.
 * @reference [Drake](https://github.com/RobotLocomotion/drake): bounding polynomial derivatives by their Bezier control hull.
 * @reference [hpp-core](https://github.com/humanoid-path-planner/hpp-core): upper speed bound on solid points from joint rates and lever arms.
 */
export function encloseSolid(
  size: ISolidSize,
  maps: ILinkMaps,
  rates: ILinkRates | null,
  box: MotionBox,
  boxesOnly: boolean = false,
): void {
  const { seconds, places, rates: speeds, spins, changes } = maps;
  const { points, radius, disc, lever, arm, bounds } = size;
  const first: number = rates ? rates.place[1]! + lever * rates.turn[1]! : 0;
  const second: number = rates ? rates.place[2]! + lever * rates.turn[2]! : 0;
  const fourth: number = rates ? rates.place[4]! + lever * rates.turn[4]! : 0;
  const way0: number = rates ? rates.place[1]! + arm * rates.turn[1]! : 0;
  const way1: number = rates ? rates.place[2]! + arm * rates.turn[2]! : 0;
  const way2: number = rates ? rates.place[4]! + arm * rates.turn[4]! : 0;
  const squared: number = seconds * seconds;
  const cubicTerm: number = CUBIC * squared * squared * way2;
  const quadTerm: number = (squared / 8) * way1;
  const linearTerm: number = (seconds / 2) * way0;
  const roundBias: number = seconds * first;
  const nPlaces: number = places.length;
  const lastPlace: number = nPlaces - 1;
  const nCoords: number = points.length;
  const discAx: number = disc ? disc.axis.x : 0;
  const discAy: number = disc ? disc.axis.y : 0;
  const discAz: number = disc ? disc.axis.z : 0;
  const discR: number = disc ? disc.radius : 0;
  const isOriginPoint: boolean =
    nCoords === 3 &&
    points[0] === 0 &&
    points[1] === 0 &&
    points[2] === 0 &&
    disc === null &&
    radius === 0;
  let far: number = lever;

  for (let axis: number = 0; axis < 3; ++axis) {
    const rowOff: number = 4 * axis;
    const boxLeast: number = box.least[axis]!;
    const boxMost: number = box.most[axis]!;
    if (
      boxesOnly &&
      bounds !== undefined &&
      boxLeast < Infinity &&
      boxMost > -Infinity
    ) {
      const cx: number = bounds[0]!;
      const cy: number = bounds[1]!;
      const cz: number = bounds[2]!;
      const ex: number = bounds[3]!;
      const ey: number = bounds[4]!;
      const ez: number = bounds[5]!;
      let estPosAll: number = -Infinity;
      let estPosEnds: number = -Infinity;
      let estNegAll: number = -Infinity;
      let estNegEnds: number = -Infinity;
      for (let k: number = 0; k < nPlaces; ++k) {
        const map: Float64Array = places[k]!;
        const x: number = map[rowOff]!;
        const y: number = map[rowOff + 1]!;
        const z: number = map[rowOff + 2]!;
        const shift: number = map[rowOff + 3]!;
        const cDot: number = x * cx + y * cy + z * cz;
        const rDot: number = Math.abs(x) * ex + Math.abs(y) * ey + Math.abs(z) * ez;
        const pad: number = 8 * Number.EPSILON * (Math.abs(cDot) + rDot);
        let extra: number = radius;
        if (disc !== null) {
          const normSq: number = x * x + y * y + z * z;
          const along: number = x * discAx + y * discAy + z * discAz;
          const perpSq: number = normSq - along * along;
          if (perpSq > 0) extra += discR * Math.sqrt(perpSq);
        }
        const pos: number = shift + cDot + rDot + pad + extra;
        const neg: number = -shift - cDot + rDot + pad + extra;
        if (pos > estPosAll) estPosAll = pos;
        if (neg > estNegAll) estNegAll = neg;
        if (k === 0 || k === lastPlace) {
          if (pos > estPosEnds) estPosEnds = pos;
          if (neg > estNegEnds) estNegEnds = neg;
        }
      }
      const estNegMost: number = rates !== null
        ? Math.min(estNegAll + cubicTerm, estNegEnds + quadTerm, estNegEnds + linearTerm)
        : estNegEnds;
      const estNegWide: number = estNegMost + BOUND_ROUNDING * (Math.abs(estNegMost) + roundBias);
      const estPosMost: number = rates !== null
        ? Math.min(estPosAll + cubicTerm, estPosEnds + quadTerm, estPosEnds + linearTerm)
        : estPosEnds;
      const estPosWide: number = estPosMost + BOUND_ROUNDING * (Math.abs(estPosMost) + roundBias);
      if (-estNegWide >= boxLeast && estPosWide <= boxMost) continue;
    }
    let posAll: number = -Infinity;
    let posEnds: number = -Infinity;
    let negAll: number = -Infinity;
    let negEnds: number = -Infinity;
    if (isOriginPoint) {
      for (let k: number = 0; k < nPlaces; ++k) {
        const shift: number = places[k]![rowOff + 3]!;
        const neg: number = -shift;
        if (shift > posAll) posAll = shift;
        if (neg > negAll) negAll = neg;
        if (k === 0 || k === lastPlace) {
          if (shift > posEnds) posEnds = shift;
          if (neg > negEnds) negEnds = neg;
        }
      }
    } else if (nCoords === 3) {
      const p0x: number = points[0]!;
      const p0y: number = points[1]!;
      const p0z: number = points[2]!;
      for (let k: number = 0; k < nPlaces; ++k) {
        const map: Float64Array = places[k]!;
        const x: number = map[rowOff]!;
        const y: number = map[rowOff + 1]!;
        const z: number = map[rowOff + 2]!;
        const shift: number = map[rowOff + 3]!;
        const d: number = x * p0x + y * p0y + z * p0z;
        const maxDot: number = d > -Infinity ? d : -Infinity;
        const minDot: number = d < Infinity ? d : Infinity;
        let extra: number = radius;
        if (disc !== null) {
          const normSq: number = x * x + y * y + z * z;
          const along: number = x * discAx + y * discAy + z * discAz;
          const perpSq: number = normSq - along * along;
          if (perpSq > 0) extra += discR * Math.sqrt(perpSq);
        }
        const pos: number = shift + maxDot + extra;
        const neg: number = -shift - minDot + extra;
        if (pos > posAll) posAll = pos;
        if (neg > negAll) negAll = neg;
        if (k === 0 || k === lastPlace) {
          if (pos > posEnds) posEnds = pos;
          if (neg > negEnds) negEnds = neg;
        }
      }
    } else if (nCoords === 6) {
      const p0x: number = points[0]!;
      const p0y: number = points[1]!;
      const p0z: number = points[2]!;
      const p1x: number = points[3]!;
      const p1y: number = points[4]!;
      const p1z: number = points[5]!;
      for (let k: number = 0; k < nPlaces; ++k) {
        const map: Float64Array = places[k]!;
        const x: number = map[rowOff]!;
        const y: number = map[rowOff + 1]!;
        const z: number = map[rowOff + 2]!;
        const shift: number = map[rowOff + 3]!;
        const d0: number = x * p0x + y * p0y + z * p0z;
        const d1: number = x * p1x + y * p1y + z * p1z;
        let maxDot: number = -Infinity;
        let minDot: number = Infinity;
        if (d0 > maxDot) maxDot = d0;
        if (d0 < minDot) minDot = d0;
        if (d1 > maxDot) maxDot = d1;
        if (d1 < minDot) minDot = d1;
        let extra: number = radius;
        if (disc !== null) {
          const normSq: number = x * x + y * y + z * z;
          const along: number = x * discAx + y * discAy + z * discAz;
          const perpSq: number = normSq - along * along;
          if (perpSq > 0) extra += discR * Math.sqrt(perpSq);
        }
        const pos: number = shift + maxDot + extra;
        const neg: number = -shift - minDot + extra;
        if (pos > posAll) posAll = pos;
        if (neg > negAll) negAll = neg;
        if (k === 0 || k === lastPlace) {
          if (pos > posEnds) posEnds = pos;
          if (neg > negEnds) negEnds = neg;
        }
      }
    } else if (nPlaces === 4) {
      const m0: Float64Array = places[0]!;
      const m1: Float64Array = places[1]!;
      const m2: Float64Array = places[2]!;
      const m3: Float64Array = places[3]!;
      const x0: number = m0[rowOff]!;
      const y0: number = m0[rowOff + 1]!;
      const z0: number = m0[rowOff + 2]!;
      const s0: number = m0[rowOff + 3]!;
      const x1: number = m1[rowOff]!;
      const y1: number = m1[rowOff + 1]!;
      const z1: number = m1[rowOff + 2]!;
      const s1: number = m1[rowOff + 3]!;
      const x2: number = m2[rowOff]!;
      const y2: number = m2[rowOff + 1]!;
      const z2: number = m2[rowOff + 2]!;
      const s2: number = m2[rowOff + 3]!;
      const x3: number = m3[rowOff]!;
      const y3: number = m3[rowOff + 1]!;
      const z3: number = m3[rowOff + 2]!;
      const s3: number = m3[rowOff + 3]!;
      let max0: number = -Infinity;
      let min0: number = Infinity;
      let max1: number = -Infinity;
      let min1: number = Infinity;
      let max2: number = -Infinity;
      let min2: number = Infinity;
      let max3: number = -Infinity;
      let min3: number = Infinity;
      for (let at: number = 0; at < nCoords; at += 3) {
        const px: number = points[at]!;
        const py: number = points[at + 1]!;
        const pz: number = points[at + 2]!;
        const d0: number = x0 * px + y0 * py + z0 * pz;
        if (d0 > max0) max0 = d0;
        if (d0 < min0) min0 = d0;
        const d1: number = x1 * px + y1 * py + z1 * pz;
        if (d1 > max1) max1 = d1;
        if (d1 < min1) min1 = d1;
        const d2: number = x2 * px + y2 * py + z2 * pz;
        if (d2 > max2) max2 = d2;
        if (d2 < min2) min2 = d2;
        const d3: number = x3 * px + y3 * py + z3 * pz;
        if (d3 > max3) max3 = d3;
        if (d3 < min3) min3 = d3;
      }
      let extra0: number = radius;
      let extra1: number = radius;
      let extra2: number = radius;
      let extra3: number = radius;
      if (disc !== null) {
        let along: number = x0 * discAx + y0 * discAy + z0 * discAz;
        let perpSq: number = x0 * x0 + y0 * y0 + z0 * z0 - along * along;
        if (perpSq > 0) extra0 += discR * Math.sqrt(perpSq);
        along = x1 * discAx + y1 * discAy + z1 * discAz;
        perpSq = x1 * x1 + y1 * y1 + z1 * z1 - along * along;
        if (perpSq > 0) extra1 += discR * Math.sqrt(perpSq);
        along = x2 * discAx + y2 * discAy + z2 * discAz;
        perpSq = x2 * x2 + y2 * y2 + z2 * z2 - along * along;
        if (perpSq > 0) extra2 += discR * Math.sqrt(perpSq);
        along = x3 * discAx + y3 * discAy + z3 * discAz;
        perpSq = x3 * x3 + y3 * y3 + z3 * z3 - along * along;
        if (perpSq > 0) extra3 += discR * Math.sqrt(perpSq);
      }
      const pos0: number = s0 + max0 + extra0;
      const neg0: number = -s0 - min0 + extra0;
      const pos1: number = s1 + max1 + extra1;
      const neg1: number = -s1 - min1 + extra1;
      const pos2: number = s2 + max2 + extra2;
      const neg2: number = -s2 - min2 + extra2;
      const pos3: number = s3 + max3 + extra3;
      const neg3: number = -s3 - min3 + extra3;
      if (pos0 > posAll) posAll = pos0;
      if (neg0 > negAll) negAll = neg0;
      if (pos0 > posEnds) posEnds = pos0;
      if (neg0 > negEnds) negEnds = neg0;
      if (pos1 > posAll) posAll = pos1;
      if (neg1 > negAll) negAll = neg1;
      if (pos2 > posAll) posAll = pos2;
      if (neg2 > negAll) negAll = neg2;
      if (pos3 > posAll) posAll = pos3;
      if (neg3 > negAll) negAll = neg3;
      if (pos3 > posEnds) posEnds = pos3;
      if (neg3 > negEnds) negEnds = neg3;
    } else {
      for (let k: number = 0; k < nPlaces; ++k) {
        const map: Float64Array = places[k]!;
        const x: number = map[rowOff]!;
        const y: number = map[rowOff + 1]!;
        const z: number = map[rowOff + 2]!;
        const shift: number = map[rowOff + 3]!;
        let maxDot: number = -Infinity;
        let minDot: number = Infinity;
        for (let at: number = 0; at < nCoords; at += 3) {
          const d: number = x * points[at]! +
            y * points[at +
            1]! +
            z * points[at +
            2]!;
          if (d > maxDot) maxDot = d;
          if (d < minDot) minDot = d;
        }
        let extra: number = radius;
        if (disc !== null) {
          const normSq: number = x * x + y * y + z * z;
          const along: number = x * discAx + y * discAy + z * discAz;
          const perpSq: number = normSq - along * along;
          if (perpSq > 0) extra += discR * Math.sqrt(perpSq);
        }
        const pos: number = shift + maxDot + extra;
        const neg: number = -shift - minDot + extra;
        if (pos > posAll) posAll = pos;
        if (neg > negAll) negAll = neg;
        if (k === 0 || k === lastPlace) {
          if (pos > posEnds) posEnds = pos;
          if (neg > negEnds) negEnds = neg;
        }
      }
    }
    const negMost: number = rates !== null
      ? Math.min(negAll + cubicTerm, negEnds + quadTerm, negEnds + linearTerm)
      : negEnds;
    const absNeg: number = Math.abs(negMost);
    const negWide: number = negMost + BOUND_ROUNDING * (absNeg + roundBias);
    if (-negWide < box.least[axis]!) box.least[axis] = -negWide;
    if (absNeg > far) far = absNeg;

    const posMost: number = rates !== null
      ? Math.min(posAll + cubicTerm, posEnds + quadTerm, posEnds + linearTerm)
      : posEnds;
    const absPos: number = Math.abs(posMost);
    const posWide: number = posMost + BOUND_ROUNDING * (absPos + roundBias);
    if (posWide > box.most[axis]!) box.most[axis] = posWide;
    if (absPos > far) far = absPos;
  }

  if (boxesOnly) return;

  let maxLen: number = -Infinity;
  let endLen: number = -Infinity;
  const lastSpeed: number = speeds.length - 1;
  for (let i: number = 0; i < speeds.length; ++i) {
    const len: number = longestImage(size, speeds[i]!, spins[i]!);
    if (len > maxLen) maxLen = len;
    if (i === 0 || i === lastSpeed) {
      if (len > endLen) endLen = len;
    }
  }
  // The rate of the cubic divides a difference of two places by the length of the section.
  const speed: number = rates
    ? Math.min(
        first,
        endLen + (seconds / 2) * second,
        maxLen + CUBIC_RATE * squared * seconds * fourth + (BOUND_ROUNDING * far) / seconds,
      )
    : endLen;
  const spin: number = Math.max(spins[0]!, spins[spins.length - 1]!);
  const turn: number = rates
    ? Math.min(rates.turn[1]!, spin + (seconds / 2) * rates.turn[2]!)
    : spin;
  box.speed = Math.max(box.speed, (1 + BOUND_ROUNDING) * speed);
  box.turn = Math.max(box.turn, (1 + BOUND_ROUNDING) * turn);
  if (!rates) return;
  // The second rate of the cubic divides the same difference by the square of the length.
  let bent: number = -Infinity;
  for (let i: number = 0; i < changes.length; ++i) {
    const map: Float64Array = changes[i]!;
    const len: number = longestImage(size, map, matrixSize(map));
    if (len > bent) bent = len;
  }
  const acceleration: number = Math.min(
    second,
    bent + CUBIC_CHANGE * squared * fourth + (BOUND_ROUNDING * (far + roundBias)) / squared,
  );
  box.acceleration =
    Math.max(box.acceleration, (1 + BOUND_ROUNDING) * acceleration);
  box.spin = Math.max(box.spin, (1 + BOUND_ROUNDING) * rates.spin);
}
