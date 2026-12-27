import { cubicHullBounds } from "../cubic-piece/cubicHullBounds";
import type { ICubicRoots } from "./ICubicRoots";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import { encloseUnitPolynomialRoots } from "./solveUnitPolynomialRoots";

/**
 * Signs and distinct roots of a cubic minus a level in local seconds.
 *
 * Differentiate the played curve in physical seconds to measureOrder, then
 * subtract the moving bound. With order one, differentiate the difference too.
 * Converting t = seconds * u and subtracting the level in fractions preserves even
 * crossings that no binary64 value of the absolute clock can separate.
 * Endpoint signs are separate from the open interval's Sturm counts.
 */
export function encloseCubicLevel(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number = 0,
  order: 0 | 1 = 0,
  bound?: Float64Array,
  measureOrder: 0 | 1 | 2 = 0,
): ICubicRoots {
  const first: number = coefficients[offset + order]!;
  const sign: number = first < level ? -1 : first > level ? 1 : 0;
  if (
    measureOrder === 0 && bound === undefined && (seconds === 0 ||
      (coefficients[offset + 3] === 0 && coefficients[offset + 2] === 0 &&
        (order === 1 || coefficients[offset + 1] === 0)))
  )
    return { type: "constant", atStart: sign, afterStart: sign, atEnd: sign, interior: [] };
  if (seconds > 0 && order === 0 && measureOrder <= 1 &&
    (!bound || (bound[1] === 0 && bound[2] === 0 && bound[3] === 0))) {
    const hull = cubicHullBounds(coefficients, offset, seconds);
    const min: number = measureOrder === 0 ? hull.min : -hull.maxAbsRate;
    const max: number = measureOrder === 0 ? hull.max : hull.maxAbsRate;
    // A strict comparison against a rounded sum leaves at least one
    // representable step. Equality still needs the exact difference.
    const threshold: number = bound ? bound[0]! + level : level;
    if (threshold < min || threshold > max) {
      const away: number = threshold < min ? 1 : -1;
      const degree: number = coefficients[offset + 3] !== 0 ? 3
        : coefficients[offset + 2] !== 0 ? 2 : coefficients[offset + 1] !== 0 ? 1 : 0;
      return {
        type: degree <= measureOrder ? "constant" : degree === measureOrder + 1 ? "affine" : "polynomial",
        atStart: away, afterStart: away, atEnd: away, interior: [],
      };
    }
  }
  const coefficient = (degree: number): IMotionKeyFraction => {
    const power: number = degree + measureOrder;
    let term: IMotionKeyFraction = power <= 3
      ? toMotionKeyFraction(coefficients[offset + power]!)
      : MOTION_KEY_ZERO;
    for (let step: number = 0; step < measureOrder; ++step)
      term = scaleMotionKeyFraction(term, BigInt(power - step));
    return !bound || bound[degree] === 0
      ? term
      : subtractMotionKeyFractions(term, toMotionKeyFraction(bound[degree]!));
  };
  const initial: IMotionKeyFraction = subtractMotionKeyFractions(coefficient(order), toMotionKeyFraction(level));
  if (seconds === 0) {
    const at: number = initial.numerator < 0n ? -1 : initial.numerator > 0n ? 1 : 0;
    return { type: "constant", atStart: at, afterStart: at, atEnd: at, interior: [] };
  }
  const duration: IMotionKeyFraction = toMotionKeyFraction(seconds);
  const polynomial: IMotionKeyFraction[] = [initial];
  let power: IMotionKeyFraction = MOTION_KEY_ONE;
  let type: ICubicRoots["type"] = "constant";
  for (let degree: number = 1 + order; degree <= 3; ++degree) {
    power = multiplyMotionKeyFractions(power, duration);
    const term: IMotionKeyFraction = coefficient(degree);
    if (term.numerator !== 0n) type = degree - order === 1 ? "affine" : "polynomial";
    polynomial.push(multiplyMotionKeyFractions(
      order === 0 ? term : scaleMotionKeyFraction(term, BigInt(degree)),
      power,
    ));
  }
  return { type, ...encloseUnitPolynomialRoots(polynomial, 0, seconds, MOTION_KEY_ZERO, duration) };
}
