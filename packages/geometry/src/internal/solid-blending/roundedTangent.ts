import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { CARRY_SOLID_BLEND_RAIL_TURN } from "./CARRY_SOLID_BLEND_RAIL_TURN";
import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";
import type { ICarrySolidBlendRailTangentSpan } from "./ICarrySolidBlendRailTangentSpan";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const positiveModulo = AutoMovieGeometryMath.positiveModulo;

/**
 * The tangent of a periodic cubic rail is a piecewise quadratic. Round its
 * jump in second derivative over disjoint intervals about the knots. The
 * value at each knot stays exact, so the registered sampling grid is held.
 */
export function roundedTangent(
  rail: ICarrySolidBlendRailChart,
  count: number,
  condition: number,
): ((c: number) => ICarrySolidBlendRailCurve) | null {
  const step: number = CARRY_SOLID_BLEND_RAIL_TURN / count;
  const spans: ICarrySolidBlendRailTangentSpan[] = [];
  for (let i: number = 0; i < count; ++i) {
    const c: number = i * step;
    const knot: ICarrySolidBlendRailCurve = rail.at(c);
    const before: CarrySolidBlendRailV2 = rail.jerk(c - step / 2);
    const after: CarrySolidBlendRailV2 = rail.jerk(c + step / 2);
    const jump: CarrySolidBlendRailV2 = [
      after[0] - before[0],
      after[1] - before[1],
    ];
    const speed: number = hypotBinary64(knot.d1[0], knot.d1[1]);
    if (speed <= 0) return null;
    const limit: number = step / 4;
    const slope: number =
      hypotBinary64(knot.d2[0], knot.d2[1]) +
      (limit / 2) *
        Math.max(
          hypotBinary64(before[0], before[1]),
          hypotBinary64(after[0], after[1]),
        );
    // The first bound leaves at least 3/4 of the knot speed through the
    // rounded interval. The second limits the perturbation to 1/8 of that
    // knot speed in the inverse metric, where a positive product with the
    // exact tangent guarantees the kept-side determinant.
    const width: number = Math.min(
      limit,
      speed / (4 * slope),
      Math.sqrt(speed / (16 * condition * hypotBinary64(jump[0], jump[1]))),
    );
    spans.push({ knot, before, jump, width });
  }
  return (c: number): ICarrySolidBlendRailCurve => {
    const index: number = Math.round(c / step);
    const delta: number = c - index * step;
    const { knot, before, jump, width } =
      spans[positiveModulo(index, count)]!;
    if (Math.abs(delta) >= width) {
      const edge: ICarrySolidBlendRailCurve = rail.at(c);
      return { p: edge.d1, d1: edge.d2, d2: rail.jerk(c) };
    }
    const t: number = (delta / width + 1) / 2;
    // Replace the positive part of delta squared by its endpoint-jet
    // quintic. It agrees with the two quadratics to second order at the
    // ends and vanishes at the central knot.
    const value: number = width ** 2 *
      powBinary64(t, 3) *
      (-2 +
      t * (5 -
      2 * t));
    const first: number = (width / 2) * t ** 2 * (-6 + t * (20 - 10 * t));
    const second: number = (t / 4) * (-12 + t * (60 - 40 * t));
    return {
      p: [0, 1].map(
        (k) =>
          knot.d1[k]! +
          delta * knot.d2[k]! +
          (delta ** 2 * before[k]! + value * jump[k]!) / 2,
      ) as CarrySolidBlendRailV2,
      d1: [0, 1].map(
        (k) => knot.d2[k]! + delta * before[k]! + (first * jump[k]!) / 2,
      ) as CarrySolidBlendRailV2,
      d2: [0, 1].map((k) => before[k]! + (second * jump[k]!) / 2) as CarrySolidBlendRailV2,
    };
  };
}
