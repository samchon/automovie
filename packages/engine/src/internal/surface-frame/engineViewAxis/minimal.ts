import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieEngineAxisDirection } from "../../../geometry/AutoMovieEngineAxisDirection";
import { AutoMovieEngineNaturalSpline } from "../../../geometry/AutoMovieEngineNaturalSpline";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineViewAxisJet } from "../../../geometry/AutoMovieEngineViewAxisJet";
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
  const stations: number[] = knots.map(
    (k: IAutoMovieViewAxis.IAxisKnot): number => k.station,
  );
  const splines: IAutoMovieNaturalCubicSpline[] = [0, 1, 2].map(
    (c: number): IAutoMovieNaturalCubicSpline =>
      AutoMovieEngineNaturalSpline.create(
        stations,
        knots.map((k: IAutoMovieViewAxis.IAxisKnot): number => k.point[c]!),
      ),
  );
  function point(s: number): AutoMovieVector3Tuple {
    return splines.map((p: IAutoMovieNaturalCubicSpline): number =>
      AutoMovieEngineNaturalSpline.evaluate(p, s),
    ) as AutoMovieVector3Tuple;
  }
  function tangent(s: number): AutoMovieVector3Tuple {
    return AutoMovieEngineAxisDirection.unit(
      splines.map(
        (p: IAutoMovieNaturalCubicSpline): number =>
          AutoMovieEngineNaturalSpline.derivative(p, s)[0],
      ) as AutoMovieVector3Tuple,
    );
  }

  // The frame at the first knot: u square to the tangent there.
  const s0: number = stations[0]!;
  const t0: AutoMovieVector3Tuple = tangent(s0);
  const u0: AutoMovieVector3Tuple = projectUnitDirection(u, t0);

  // Double reflection from (s, r) to s + h: reflect by the chord, then by
  // the difference of the reflected tangent and the new one.
  function reflect(
    s: number,
    r: AutoMovieVector3Tuple,
    h: number,
  ): AutoMovieVector3Tuple {
    const x0: AutoMovieVector3Tuple = point(s);
    const x1: AutoMovieVector3Tuple = point(s + h);
    const t: AutoMovieVector3Tuple = tangent(s);
    const t1: AutoMovieVector3Tuple = tangent(s + h);
    const v1: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(x1, x0);
    const c1: number = AutoMovieEngineSolidVector.dot(v1, v1);
    if (c1 === 0 && v1.every((value: number): boolean => value === 0)) return r;
    const rL: AutoMovieVector3Tuple = AutoMovieEngineAxisDirection.reflect(
      r,
      v1,
      c1,
    );
    const tL: AutoMovieVector3Tuple = AutoMovieEngineAxisDirection.reflect(
      t,
      v1,
      c1,
    );
    const v2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(t1, tL);
    const c2: number = AutoMovieEngineSolidVector.dot(v2, v2);
    return AutoMovieEngineAxisDirection.reflect(rL, v2, c2);
  }

  // The chart axis carried to the first knot's station plus (`ahead`) and
  // minus (`behind`) whole steps, each node once from the one before it as
  // stations reach it.
  const ahead: AutoMovieVector3Tuple[] = [u0];
  const behind: AutoMovieVector3Tuple[] = [u0];
  function node(k: number, sign: 1 | -1): AutoMovieVector3Tuple {
    const nodes: AutoMovieVector3Tuple[] = sign > 0 ? ahead : behind;
    while (nodes.length <= k) {
      const i: number = nodes.length - 1;
      nodes.push(reflect(s0 + sign * i * step, nodes[i]!, sign * step));
    }
    return nodes[k]!;
  }

  function at(station: number): IAutoMovieLoftSectionFrame {
    // One partial step from the last whole step on the first knot's side, so
    // a station's frame depends on the station alone and meets the next
    // node's.
    const span: number = station - s0;
    const sign: 1 | -1 = span < 0 ? -1 : 1;
    const k: number = Number.isFinite(span)
      ? Math.floor(Math.abs(span) / step)
      : 0;
    const r: AutoMovieVector3Tuple = reflect(
      s0 + sign * k * step,
      node(k, sign),
      span - sign * k * step,
    );
    const t: AutoMovieVector3Tuple = tangent(station);
    const ru: AutoMovieVector3Tuple = projectUnitDirection(r, t);
    return {
      origin: point(station),
      u: ru,
      v: AutoMovieEngineSolidVector.cross(ru, t),
    };
  }

  function jet(
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewAxisJet.IJet | null {
    const value: IAutoMovieLoftSectionFrame = at(station);
    const reads: [number, number, number][] = splines.map(
      (p: IAutoMovieNaturalCubicSpline): [number, number, number] =>
        AutoMovieEngineNaturalSpline.read(p, station),
    );
    const a: AutoMovieVector3Tuple = [reads[0]![1], reads[1]![1], reads[2]![1]];
    const b: AutoMovieVector3Tuple = [reads[0]![2], reads[1]![2], reads[2]![2]];
    const c: AutoMovieVector3Tuple = splines.map(
      (p: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieEngineNaturalSpline.jerk(p, station),
    ) as AutoMovieVector3Tuple;
    const speed: number = AutoMovieEngineSolidVector.norm(a);
    if (!(speed > 0) || speed === Infinity) return null;
    const { scale, sub, add, dot, cross } = AutoMovieEngineSolidVector;
    const t: AutoMovieVector3Tuple = scale(a, 1 / speed);
    const bt: number = dot(b, t);
    const t1: AutoMovieVector3Tuple = scale(sub(b, scale(t, bt)), 1 / speed);
    const t2: AutoMovieVector3Tuple = scale(
      sub(sub(c, scale(t, dot(c, t) + dot(b, t1))), scale(t1, 2 * bt)),
      1 / speed,
    );
    const u: AutoMovieVector3Tuple = value.u as AutoMovieVector3Tuple;
    const ut1: number = dot(u, t1);
    const ut2: number = dot(u, t2);
    return AutoMovieEngineViewAxisJet.parameter(
      {
        value,
        first: { origin: a, u: scale(t, -ut1), v: cross(u, t1) },
        second: {
          origin: b,
          u: sub(scale(t, -ut2), scale(t1, ut1)),
          v: add(scale(cross(t, t1), -ut1), cross(u, t2)),
        },
      },
      parameter,
      station,
    );
  }
  return { at, jet };
}
