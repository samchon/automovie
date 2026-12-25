import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { readNaturalSplineDerivative } from "../../curve-interpolation/readNaturalSplineDerivative";
import { readNaturalSplineValue } from "../../curve-interpolation/readNaturalSplineValue";
import { locateSpan } from "../../sorted-search/locateSpan";
import { projectUnitDirection } from "./projectUnitDirection";

/**
 * Curved axis through knots by natural cubic spline.
 *
 * Each plane is square to the tangent, its chart axes carried from the first
 * knot by minimal rotation: double reflection over whole `step`s from the
 * first knot's station, each step once, then one partial step to the station.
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
): IAutoMovieViewAxis.IAxis {
  if (!Number.isFinite(step) || step <= 0)
    throw new Error("minimal axis step must be positive and finite");
  const stations: number[] = knots.map(
    (k: IAutoMovieViewAxis.IAxisKnot): number => k.station,
  );
  const sx: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    stations,
    knots.map((k: IAutoMovieViewAxis.IAxisKnot): number => k.point[0]),
  );
  const sy: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    stations,
    knots.map((k: IAutoMovieViewAxis.IAxisKnot): number => k.point[1]),
  );
  const sz: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    stations,
    knots.map((k: IAutoMovieViewAxis.IAxisKnot): number => k.point[2]),
  );

  /** Evaluate the 3D spline point sharing one located span across X/Y/Z. */
  function pointAtSpan(s: number, k: number): AutoMovieVector3Tuple {
    return [
      readNaturalSplineValue(sx, s, k),
      readNaturalSplineValue(sy, s, k),
      readNaturalSplineValue(sz, s, k),
    ];
  }

  /** Evaluate the unit spline tangent sharing one located span across X/Y/Z. */
  function tangentAtSpan(s: number, k: number): AutoMovieVector3Tuple {
    return AutoMovieGeometryAxisDirection.unit([
      readNaturalSplineDerivative(sx, s, k)[0],
      readNaturalSplineDerivative(sy, s, k)[0],
      readNaturalSplineDerivative(sz, s, k)[0],
    ]);
  }

  // The frame at the first knot: u square to the tangent there.
  const s0: number = stations[0]!;
  const k0: number = locateSpan(stations, s0);
  const x0First: AutoMovieVector3Tuple = pointAtSpan(s0, k0);
  const t0: AutoMovieVector3Tuple = tangentAtSpan(s0, k0);
  const u0: AutoMovieVector3Tuple = projectUnitDirection(u, t0);

  // Double reflection from (x0, t, r) to (x1, t1): reflect by the chord, then
  // by the difference of the reflected tangent and the new one.
  function reflectPoints(
    x0: AutoMovieVector3Tuple,
    t: AutoMovieVector3Tuple,
    x1: AutoMovieVector3Tuple,
    t1: AutoMovieVector3Tuple,
    r: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const v1: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(x1, x0);
    const c1: number = AutoMovieGeometrySolidVector.dot(v1, v1);
    if (c1 === 0 && v1.every((value: number): boolean => value === 0)) return r;
    const rL: AutoMovieVector3Tuple = AutoMovieGeometryAxisDirection.reflect(
      r,
      v1,
      c1,
    );
    const tL: AutoMovieVector3Tuple = AutoMovieGeometryAxisDirection.reflect(
      t,
      v1,
      c1,
    );
    const v2: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(t1, tL);
    const c2: number = AutoMovieGeometrySolidVector.dot(v2, v2);
    return AutoMovieGeometryAxisDirection.reflect(rL, v2, c2);
  }

  // Carry through the finite spline once, retaining each transport node's
  // point and unit tangent so later queries never re-evaluate the start node.
  const end: number = stations.at(-1)!;
  const count: number = Math.floor((end - s0) / step);
  const nodes: AutoMovieVector3Tuple[] = [u0];
  const nodePoints: AutoMovieVector3Tuple[] = [x0First];
  const nodeTangents: AutoMovieVector3Tuple[] = [t0];
  for (let i: number = 0; i < count; ++i) {
    const start: number = s0 + i * step;
    const sNext: number = start + step;
    const kNext: number = locateSpan(stations, sNext);
    const x1: AutoMovieVector3Tuple = pointAtSpan(sNext, kNext);
    const t1: AutoMovieVector3Tuple = tangentAtSpan(sNext, kNext);
    nodes.push(
      reflectPoints(nodePoints[i]!, nodeTangents[i]!, x1, t1, nodes[i]!),
    );
    const nextNodeStation: number = s0 + (i + 1) * step;
    if (Object.is(nextNodeStation, sNext)) {
      nodePoints.push(x1);
      nodeTangents.push(t1);
    } else {
      const kNode: number = locateSpan(stations, nextNodeStation);
      nodePoints.push(pointAtSpan(nextNodeStation, kNode));
      nodeTangents.push(tangentAtSpan(nextNodeStation, kNode));
    }
  }

  function insideWithSample(
    station: number,
    xAtStation: AutoMovieVector3Tuple,
    tAtStation: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const k: number = Math.floor((station - s0) / step);
    const start: number = s0 + k * step;
    if (station === start) return nodes[k]!;
    const target: number = start + (station - start);
    if (Object.is(target, station))
      return reflectPoints(
        nodePoints[k]!,
        nodeTangents[k]!,
        xAtStation,
        tAtStation,
        nodes[k]!,
      );
    const kt: number = locateSpan(stations, target);
    return reflectPoints(
      nodePoints[k]!,
      nodeTangents[k]!,
      pointAtSpan(target, kt),
      tangentAtSpan(target, kt),
      nodes[k]!,
    );
  }
  const kEnd: number = locateSpan(stations, end);
  const last: AutoMovieVector3Tuple = insideWithSample(
    end,
    pointAtSpan(end, kEnd),
    tangentAtSpan(end, kEnd),
  );

  function frameWithSample(
    station: number,
    origin: AutoMovieVector3Tuple,
    t: AutoMovieVector3Tuple,
  ): IAutoMovieLoftSectionFrame {
    const r: AutoMovieVector3Tuple =
      station <= s0
        ? u0
        : station >= end
          ? last
          : insideWithSample(station, origin, t);
    const ru: AutoMovieVector3Tuple = projectUnitDirection(r, t);
    return {
      origin,
      u: ru,
      v: AutoMovieGeometrySolidVector.cross(ru, t),
    };
  }

  function at(station: number): IAutoMovieLoftSectionFrame {
    const k: number = locateSpan(stations, station);
    return frameWithSample(
      station,
      pointAtSpan(station, k),
      tangentAtSpan(station, k),
    );
  }

  function jet(
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewAxisJet.IJet | null {
    const k: number = locateSpan(stations, station);
    const origin: AutoMovieVector3Tuple = pointAtSpan(station, k);
    const dx: [number, number] = readNaturalSplineDerivative(sx, station, k);
    const dy: [number, number] = readNaturalSplineDerivative(sy, station, k);
    const dz: [number, number] = readNaturalSplineDerivative(sz, station, k);
    const a: AutoMovieVector3Tuple = [dx[0], dy[0], dz[0]];
    const b: AutoMovieVector3Tuple = [dx[1], dy[1], dz[1]];
    const unitTangent: AutoMovieVector3Tuple =
      AutoMovieGeometryAxisDirection.unit(a);
    const value: IAutoMovieLoftSectionFrame = frameWithSample(
      station,
      origin,
      unitTangent,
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
    const speed: number = AutoMovieGeometrySolidVector.norm(a);
    // Spline derivative norm can overflow binary64 on extreme tangent magnitudes.
    if (speed <= 0 || speed === Infinity) return null;
    const { scale, sub, add, dot, cross } = AutoMovieGeometrySolidVector;
    const t: AutoMovieVector3Tuple = scale(a, 1 / speed);
    const bt: number = dot(b, t);
    const t1: AutoMovieVector3Tuple = scale(sub(b, scale(t, bt)), 1 / speed);
    const t2: AutoMovieVector3Tuple = scale(
      sub(sub(c, scale(t, dot(c, t) + dot(b, t1))), scale(t1, 2 * bt)),
      1 / speed,
    );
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
  return { at, jet };
}
