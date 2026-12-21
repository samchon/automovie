import {
  AutoMovieGeometryLoftContract,
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import type {
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Transform a section tangent under a fixed positive directional scale.
 *
 * Derived by differentiating atan2(b sin θ, a cos θ) twice. Translation
 * cancels in the tangent, so moving the centre never changes the angle's
 * knots, range, interpolation parameter or derivative law.
 */
export function transformHumanNativeSourceAngle(
  source: IAutoMovieViewPart.IOutline,
  a: number,
  b: number,
  stations: readonly number[] = [],
): IAutoMovieViewPart.IOutline {
  if (a === b) return source;
  const preparedResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(source);
  if (!preparedResult.success)
    throw new Error(humanResultReason(preparedResult));
  const prepared: IAutoMovieViewOutline.IOutline = preparedResult.value;
  const span: number = prepared.spline.xs.at(-1)! - prepared.spline.xs[0]!;
  // Transforming a tangent and interpolating it do not commute. Include
  // measured planes in the same parameter as the original angle knots.
  const [from, to] = prepared.domain;
  const gap = AutoMovieGeometryLoftContract.splineGap([from, to]);
  const knots: Pick<IAutoMovieViewPart.IKnot, "site" | "station">[] = [...source.knots];
  for (const station of stations)
    if (station - from >= gap && to - station >= gap &&
        knots.every((k) => Math.abs(k.station - station) >= gap))
      knots.push({ site: "scale." + station, station });
  if (knots.length !== source.knots.length) knots.sort((u, v) => u.station - v.station);
  function transform(
    theta: number,
    c: number = Math.cos(theta),
    s: number = Math.sin(theta),
  ): number {
    const raw: number = Math.atan2(b * s, a * c);
    return raw + 2 * Math.PI * Math.round((theta - raw) / (2 * Math.PI));
  }
  return {
    ...source,
    knots: knots.map(
      (k): IAutoMovieViewPart.IKnot => {
        const readResult = AutoMovieGeometryViewOutlineRead.at(prepared, k.station);
        if (!readResult.success) throw new Error(humanResultReason(readResult));
        const read = readResult.value;
        const theta: number = read.value;
        const c: number = Math.cos(theta);
        const s: number = Math.sin(theta);
        const denominator: number = a * a * c * c + b * b * s * s;
        const first: number = (a * b) / denominator;
        const second: number =
          (2 * a * b * (a * a - b * b) * s * c) /
          (denominator * denominator);
        const value: number = transform(theta, c, s);
        const d1: number = first * read.parameterJet[0] * span;
        const d2: number =
          (second * read.parameterJet[0] ** 2 +
            first * read.parameterJet[1]) *
          span *
          span;
        if (
          !Number.isFinite(value) || !Number.isFinite(d1) || !Number.isFinite(d2)
        )
          throw new Error("native transformed angle2 is not representable");
        return { ...k, value, jet: { first: d1, second: d2 } };
      },
    ),
    ...(source.range === undefined
      ? {}
      : {
          range: {
            minimum:
              source.range.minimum === null
                ? null
                : transform(source.range.minimum),
            maximum:
              source.range.maximum === null
                ? null
                : transform(source.range.maximum),
          },
        }),
  };
}
