import type { AutoMovieVector3Tuple, IAutoMovieAxisDirection, IAutoMovieLoftSectionFrame, IAutoMovieNaturalCubicSpline, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieEngineAxisDirection } from "../../../geometry/AutoMovieEngineAxisDirection";
import { AutoMovieEngineNaturalSpline } from "../../../geometry/AutoMovieEngineNaturalSpline";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/**
 * Curved axis through knots by natural cubic spline.
 *
 * Each plane is square to the tangent, its chart axes carried from the first
 * knot by minimal rotation.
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
    if (c1 === 0 && v1.every((value: number): boolean => value === 0))
      return r;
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

  function at(station: number): IAutoMovieLoftSectionFrame {
    // March from the first knot in equal steps no longer than `step`,
    // so a station's frame depends on the station alone.
    const span: number = station - s0;
    const n: number = Math.max(1, Math.ceil(Math.abs(span) / step));
    const h: number = span / n;
    let r: AutoMovieVector3Tuple = u0;
    for (let i: number = 0; i < n; i++) r = reflect(s0 + i * h, r, h);
    const t: AutoMovieVector3Tuple = tangent(station);
    const ru: AutoMovieVector3Tuple = projectUnitDirection(r, t);
    return {
      origin: point(station),
      u: ru,
      v: AutoMovieEngineSolidVector.cross(ru, t),
    };
  }
  return { at };
}

/** Project a direction to a unit in a tangent's normal plane, scale-safely. */
function projectUnitDirection(
  a: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieEngineAxisDirection.project(a, tangent);
  return AutoMovieEngineAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );
}
