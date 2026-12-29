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
