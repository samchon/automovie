import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { Bounds } from "./Bounds";
import type { IPushStretch } from "./IPushStretch";
import { chainBounds } from "./chainBounds";
import { curveBounds } from "./curveBounds";
import { listWaySpans } from "./listWaySpans";
import { multiplyBounds } from "./multiplyBounds";

const AXES: readonly number[] = [0, 1, 2];
const DERIVATIVES: readonly (0 | 1 | 2 | 3)[] = [1, 2, 3];

/**
 * Read the push that carries a frame along its way, from the way and its progress alone.
 *
 * With `p` the way and `s` the progress the acceleration is `p″ s′² + p′ s″`, and whatever
 * carries the frame gives this and holds its weight besides. So the push is that sum and
 * `fall` upward. It asks for no mass, because force and weight both grow with it.
 *
 * @param fall Acceleration of free fall, against the up direction Y of the way.
 */
export function listPushes(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
  fall: number,
): readonly IPushStretch[] {
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  return listWaySpans(way, progress).map(
    ({ pace, piece, from, to }): IPushStretch => {
      const [start, base]: readonly [number, number] = [
        progress.times[pace]!,
        way.times[piece]!,
      ];
      const at = (second: number): number => cubicValue(progress.coefficients, 4 * pace, second - start) - base;
      const offset = (axis: number): number => 4 * (3 * piece + axis);
      const speed = (second: number): number => {
        const [s, s1]: readonly [number, number] = [
          at(second),
          cubicRate(progress.coefficients, 4 * pace, second - start),
        ];
        return Math.abs(s1) * Math.sqrt(AXES.reduce((sum, axis) => {
          const rate = cubicRate(way.coefficients, offset(axis), s);
          return sum + rate * rate;
        }, 0));
      };
      const sizes = (
        first: number,
        last: number,
      ): { readonly steps: Bounds; readonly places: Bounds } => {
        const range = cubicRange(
          progress.coefficients,
          4 * pace,
          first - start,
          last - start,
        );
        return {
          steps: curveBounds(progress, pace, [0], first - start, last - start, DERIVATIVES),
          places: curveBounds(
            way,
            piece,
            AXES,
            range.least - base,
            range.greatest - base,
            DERIVATIVES,
          ),
        };
      };
      const whole = sizes(from, to);
      return {
        from,
        to,
        speeds: [speed(from), speed(to)],
        fastest: whole.steps[1] * whole.places[1],
        read: (second) => {
          const s: number = at(second);
          const [s1, s2, s3]: readonly [number, number, number] = [
            cubicRate(progress.coefficients, 4 * pace, second - start),
            cubicAcceleration(progress.coefficients, 4 * pace, second - start),
            6 * progress.coefficients[4 * pace + 3]!,
          ];
          const own = AXES.map((axis) => {
            const [p1, p2, p3]: readonly [number, number, number] = [
              cubicRate(way.coefficients, offset(axis), s),
              cubicAcceleration(way.coefficients, offset(axis), s),
              6 * way.coefficients[offset(axis) + 3]!,
            ];
            return {
              value: p2 * s1 * s1 + p1 * s2 + (axis === 1 ? fall : 0),
              rate: p3 * s1 * s1 * s1 + 3 * p2 * s1 * s2 + p1 * s3,
            };
          });
          return {
            value: own.map(({ value }) => value),
            rate: own.map(({ rate }) => rate),
          };
        },
        bound: (first, last) => {
          const { steps, places } = first === from && last === to
            ? whole
            : sizes(first, last);
          const [, s1, s2, s3]: Bounds = steps;
          const [, p1, p2, p3]: Bounds = places;
          const pace1: Bounds = [s1, s2, s3, 0, 0];
          const [b0, b1, b2, b3, b4]: Bounds = multiplyBounds(
            chainBounds([p2, p3, 0, 0, 0], steps),
            multiplyBounds(pace1, pace1),
          );
          const [g0, g1, g2, g3, g4]: Bounds = multiplyBounds(
            chainBounds([p1, p2, p3, 0, 0], steps),
            [s2, s3, 0, 0, 0],
          );
          return [b0 + g0 + fall, b1 + g1, b2 + g2, b3 + g3, b4 + g4];
        },
      };
    },
  );
}
