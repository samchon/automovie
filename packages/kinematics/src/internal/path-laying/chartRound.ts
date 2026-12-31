import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import { chainBounds } from "../path-playing/chainBounds";
import type { ISurfaceChart } from "./ISurfaceChart";
import { UNIT_CIRCLE } from "./UNIT_CIRCLE";
import { boundPolynomial } from "./boundPolynomial";
import { scaleBounds } from "./scaleBounds";

/**
 * The side of a round body about an axis, unrolled into a plane.
 *
 * Its coordinates are the metres along the axis and around it, both from the site. A frame
 * that is held away from the side goes around with its own distance from the axis, while a
 * declared place counts its metres on the side.
 *
 * @param axis Unit direction of the axis.
 * @param out From the axis to the site, across the axis.
 * @param radius Metres from the axis to the side.
 * @param ends Where the side ends along the axis, from the site.
 */
export function chartRound(
  axis: IAutoMovieVector3, out: IAutoMovieVector3, radius: number, ends: readonly [low: number, high: number],
): ISurfaceChart {
  const V = AutoMovieGeometryVector3;
  const distance: number = V.length(out);
  const outward: IAutoMovieVector3 = V.scale(out, 1 / distance);
  const around: IAutoMovieVector3 = V.cross(axis, outward);
  /** The outward direction and the one around at an angle from the site. */
  const at = (
    metres: number,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3] => {
    const angle: number = metres / distance;
    const [sine, cosine] = [
      AutoMovieGeometryMath.sin(angle),
      AutoMovieGeometryMath.cos(angle),
    ];
    return [
      V.add(V.scale(outward, cosine), V.scale(around, sine)),
      V.add(V.scale(outward, -sine), V.scale(around, cosine)),
    ];
  };
  const enter: ISurfaceChart["enter"] = (place) => {
    const from: IAutoMovieVector3 = V.add(place, out);
    const [along, right, forward]: readonly number[] = [axis, outward, around].map(
      (one) => V.dot(from, one),
    );
    const beyond: number = Math.max(0, ends[0] - along!, along! - ends[1]);
    return {
      at: [along!, distance * AutoMovieGeometryMath.atan2(forward!, right!)],
      miss: Math.max(
        beyond,
        Math.abs(Math.sqrt(right! * right! + forward! * forward!) - distance),
      ),
    };
  };
  return {
    enter,
    locate: ({ along, across = 0 }) => {
      const way: IAutoMovieVector3 = { x: along, y: 0, z: across };
      const metres: number = V.dot(way, axis);
      const out: number = Math.max(ends[0] - metres, metres - ends[1]);
      return {
        at: [metres, (V.dot(way, around) * distance) / radius],
        out: out > ROUNDING * (ends[1] - ends[0]) ? out : 0,
      };
    },
    turn: (place, direction) => [
      V.dot(direction, axis),
      V.dot(direction, at(enter(place).at[1]!)[1]),
    ],
    lift: ([along, metres], [slope, turning]) => {
      const [radial, tangent] = at(metres!);
      return {
        place: V.add(
          V.subtract(V.scale(axis, along!), out),
          V.scale(radial, distance),
        ),
        rate: V.add(V.scale(axis, slope!), V.scale(tangent, turning!)),
      };
    },
    up: ([, metres], [, turning]) => {
      const [radial, tangent] = at(metres!);
      return {
        direction: radial,
        change: V.scale(tangent, turning! / distance),
      };
    },
    bounds: ([along, metres], from, to) => {
      const axial: Bounds = boundPolynomial(along!, from, to).sizes;
      const radial: Bounds = chainBounds(
        UNIT_CIRCLE,
        scaleBounds(boundPolynomial(metres!, from, to).sizes, 1 / distance),
      );
      const circular: Bounds = scaleBounds(radial, distance);
      return {
        place: [
          axial[0] + circular[0], axial[1] + circular[1], axial[2] + circular[2],
          axial[3] + circular[3], axial[4] + circular[4],
        ],
        up: radial,
      };
    },
    period: 2 * Math.PI * distance,
    widest: null,
    breaks: [],
    outside: () => 0,
  };
}

/** Share of a length below which a distance is rounding. */
const ROUNDING = 1e-9;
