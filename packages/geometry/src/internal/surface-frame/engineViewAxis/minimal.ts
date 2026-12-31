import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { naturalSplineSpanSlope } from "../../curve-interpolation/naturalSplineSpanSlope";
import { readNaturalSplineDerivative } from "../../curve-interpolation/readNaturalSplineDerivative";
import { readNaturalSplineValue } from "../../curve-interpolation/readNaturalSplineValue";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { locateSpan } from "../../sorted-search/locateSpan";
import type { ICurvePlace } from "./ICurvePlace";
import { TRANSPORT_TWIST } from "./TRANSPORT_TWIST";
import { admitCurvedPath } from "./admitCurvedPath";
import { admitStartDirection } from "./admitStartDirection";
import { boundReflectionTwist } from "./boundReflectionTwist";
import { projectUnitDirection } from "./projectUnitDirection";
import { transportChartAxis } from "./transportChartAxis";

/** Station with the spline's point and first two derivatives there. */
interface ISample {
  readonly station: number;
  readonly point: AutoMovieVector3Tuple;
  readonly first: AutoMovieVector3Tuple;
  readonly second: AutoMovieVector3Tuple;
}

/**
 * Curved axis through knots by natural cubic spline.
 *
 * Each plane is square to the tangent, its chart axes carried from the first
 * knot by minimal rotation. Double reflection carries them over pieces of at
 * most `step`, divided until their summed twist error is proved to stay within
 * `TRANSPORT_TWIST`, then over one partial piece to the station.
 *
 * The jet differentiates the rotation-minimizing law at the transported value:
 * with the unit tangent `t`, `u' = -(u . t') t`, so `u'' = -(u . t'') t -
 * (u . t') t'`; `v = u x t` gives `v' = u x t'` and `v'' =
 * -(u . t') (t x t') + u x t''`. The tangent's derivatives come from the
 * spline's first three derivatives `a`, `b` and `c`: `t' = (b - (b . t) t) /
 * |a|` and `t'' = (c - (c . t + b . t') t - 2 (b . t) t') / |a|`.
 */
export function minimal(
  knots: readonly IAutoMovieViewAxis.IAxisKnot[],
  u: AutoMovieVector3Tuple,
  step: number,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const path = admitCurvedPath(knots, u, step);
  if (!path.success) return path;
  const { stations, splines } = path.value;
  const [sx, sy, sz] = splines;

  /** Read the point and two derivatives at a located span, its slopes found once. */
  function sampleAtSpan(station: number, k: number): ISample {
    const width: number = stations[k + 1]! - stations[k]!;
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    const first: AutoMovieVector3Tuple = [0, 0, 0];
    const second: AutoMovieVector3Tuple = [0, 0, 0];
    for (const [axis, spline] of splines.entries()) {
      const slope: number = naturalSplineSpanSlope(spline, k, width);
      point[axis] = readNaturalSplineValue(spline, station, k, width, slope);
      [first[axis], second[axis]] =
        readNaturalSplineDerivative(spline, station, k, width, slope);
    }
    return { station, point, first, second };
  }

  function placeOf({ point, first }: ISample): ICurvePlace {
    return { point, tangent: AutoMovieGeometryAxisDirection.unit(first) };
  }

  const refuseTurn = (
    station: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =>
    refuseGeometry("surface", `curved axis tangent vanishes or reverses at station ${station}, where no plane is square to it`, {
      path: "$input.knots",
      value: station,
    });

  const s0: number = stations[0]!;
  const end: number = stations.at(-1)!;
  let start: ISample = sampleAtSpan(s0, 0);
  if (start.first.every((value: number): boolean => value === 0))
    return refuseTurn(s0);
  let place: ICurvePlace = placeOf(start);
  const first: IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> =
    admitStartDirection("u", u, place.tangent);
  if (!first.success) return first;

  // Carry through the finite spline once, retaining each transport node's
  // point and unit tangent so later queries never re-evaluate the start node.
  const nodeStations: number[] = [s0];
  const nodePlaces: ICurvePlace[] = [place];
  const nodes: AutoMovieVector3Tuple[] = [first.value];
  for (let k: number = 0; k + 1 < stations.length; ++k) {
    const from: number = stations[k]!;
    const width: number = stations[k + 1]! - from;
    const count: number = Math.max(1, Math.ceil(width / step));
    for (let i: number = 1; i <= count; ++i) {
      // Pieces end exactly at the knots, so no piece spans two cubics.
      const target: number = i === count ? stations[k + 1]! : from + width * (i / count);
      const ahead: ISample[] = [sampleAtSpan(target, k)];
      while (ahead.length !== 0) {
        const stop: ISample = ahead.at(-1)!;
        const length: number = stop.station - start.station;
        const { first: a, second: b } = start;
        const twist: number = boundReflectionTwist(
          a,
          [
            a[0] + (b[0] * length) / 2,
            a[1] + (b[1] * length) / 2,
            a[2] + (b[2] * length) / 2,
          ],
          stop.first,
        );
        if (twist > TRANSPORT_TWIST * (length / (end - s0))) {
          const middle: number = start.station + length / 2;
          if (middle <= start.station || middle >= stop.station)
            return refuseTurn(stop.station);
          ahead.push(sampleAtSpan(middle, k));
          continue;
        }
        ahead.pop();
        const next: ICurvePlace = placeOf(stop);
        nodes.push(transportChartAxis(place, next, nodes.at(-1)!));
        nodeStations.push(stop.station);
        nodePlaces.push(next);
        start = stop;
        place = next;
      }
    }
  }

  function frameWithSample(
    station: number,
    origin: AutoMovieVector3Tuple,
    t: AutoMovieVector3Tuple,
  ): IAutoMovieLoftSectionFrame {
    // A station before the first or past the last node keeps that node's axis.
    const node: number =
      station >= end ? nodes.length - 1 : locateSpan(nodeStations, station);
    const r: AutoMovieVector3Tuple =
      station <= nodeStations[node]! || station >= end
        ? nodes[node]!
        : transportChartAxis(nodePlaces[node]!, { point: origin, tangent: t }, nodes[node]!);
    const ru: AutoMovieVector3Tuple = projectUnitDirection(r, t);
    return {
      origin,
      u: ru,
      v: AutoMovieGeometrySolidVector.cross(ru, t),
    };
  }

  function at(station: number): IAutoMovieLoftSectionFrame {
    const k: number = locateSpan(stations, station);
    const { point, tangent }: ICurvePlace = placeOf(sampleAtSpan(station, k));
    return frameWithSample(station, point, tangent);
  }

  function jet(
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewAxisJet.IJet | null {
    const k: number = locateSpan(stations, station);
    const { point: origin, first: a, second: b }: ISample = sampleAtSpan(station, k);
    const speed: number = AutoMovieGeometrySolidVector.norm(a);
    // The spline derivative can exceed the representable length.
    if (speed <= 0 || speed === Infinity) return null;
    const t: AutoMovieVector3Tuple = AutoMovieGeometryAxisDirection.unit(a, speed);
    const value: IAutoMovieLoftSectionFrame = frameWithSample(
      station,
      origin,
      t,
    );
    const insideRange: boolean = station >= s0 && station <= end;
    const spanH: number = stations[k + 1]! - stations[k]!;
    const c: AutoMovieVector3Tuple = insideRange
      ? [
          (sx.curvatures[k + 1]! - sx.curvatures[k]!) / spanH,
          (sy.curvatures[k + 1]! - sy.curvatures[k]!) / spanH,
          (sz.curvatures[k + 1]! - sz.curvatures[k]!) / spanH,
        ]
      : [0, 0, 0];
    const { scale, sub, add, dot, cross } = AutoMovieGeometrySolidVector;
    // A subnormal speed can have an infinite reciprocal even on a straight span.
    const inverse: number = 1 / speed;
    const perLength = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      inverse === Infinity
        ? [v[0] / speed, v[1] / speed, v[2] / speed]
        : scale(v, inverse);
    const bt: number = dot(b, t);
    const t1: AutoMovieVector3Tuple = perLength(sub(b, scale(t, bt)));
    if (t1.some((x) => Math.abs(x) === Infinity)) return null;
    const t2: AutoMovieVector3Tuple = perLength(
      sub(sub(c, scale(t, dot(c, t) + dot(b, t1))), scale(t1, 2 * bt)),
    );
    if (t2.some((x) => Math.abs(x) === Infinity)) return null;
    const uAxis: AutoMovieVector3Tuple = value.u as AutoMovieVector3Tuple;
    const ut1: number = dot(uAxis, t1);
    const ut2: number = dot(uAxis, t2);
    return AutoMovieGeometryViewAxisJet.parameter(
      {
        value,
        first: { origin: a, u: scale(t, -ut1), v: cross(uAxis, t1) },
        second: {
          origin: b,
          u: sub(scale(t, -ut2), scale(t1, ut1)),
          v: add(scale(cross(t, t1), -ut1), cross(uAxis, t2)),
        },
      },
      parameter,
      station,
    );
  }
  // Between two knots every coordinate follows one cubic.
  return { success: true, value: { at, jet, marks: (): number[] => [...stations] } };
}
