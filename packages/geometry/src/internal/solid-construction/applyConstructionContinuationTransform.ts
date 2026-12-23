import { AutoMovieGeometryLoftFrame } from "../../geometry/loft/AutoMovieGeometryLoftFrame";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";

/** Transform the host's layer into the part's station direction. */
export function applyConstructionContinuationTransform(
  l: IAutoMovieLoftChain.ILayer,
  y: number,
  n: number,
  s: 1 | -1,
): IAutoMovieLoftChain.ILayer {
  if (s === 1) {
    const copy: IAutoMovieLoftChain.ILayer = {
      ...l,
      y,
      frame: l.frame ?? AutoMovieGeometryLoftFrame.horizontal(l.y),
    };
    delete copy.view;
    delete copy.coefficientSource;
    delete copy.sectionSource;
    if (y !== l.y) delete copy.frameSource;
    return copy;
  }
  // Control point m of the part is control point -m of the host.
  /** Reindex a periodic control row into the reversed chart. */
  function points(c: readonly number[], kx: number, kz: number): number[] {
    const out: number[] = new Array<number>(2 * n);
    for (let m: number = 0; m < n; m++) {
      const j: number = (n - m) % n;
      out[m] = kx * c[j]!;
      out[n + m] = kz * c[n + j]!;
    }
    return out;
  }
  /** Reindex scalar lift controls with the phase reversal and normal sign. */
  function values(c: readonly number[], k: number): number[] {
    return Array.from(
      { length: n },
      (_: unknown, m: number): number => k * c[(n - m) % n]!,
    );
  }
  /** Transform a frame record's value and derivative by their own signs. */
  function frame(
    f: IAutoMovieLoftSectionFrame,
    ko: number,
    ku: number,
    kv: number,
  ): IAutoMovieLoftSectionFrame {
    return {
      origin: [ko * f.origin[0], ko * f.origin[1], ko * f.origin[2]],
      u: [ku * f.u[0], ku * f.u[1], ku * f.u[2]],
      v: [kv * f.v[0], kv * f.v[1], kv * f.v[2]],
    };
  }
  return {
    y,
    frame: frame(
      l.frame ?? AutoMovieGeometryLoftFrame.horizontal(l.y),
      1,
      1,
      -1,
    ),
    coefficients: points(l.coefficients, 1, -1),
    slopes: points(l.slopes, -1, 1),
    ...(l.curvatures === undefined
      ? {}
      : { curvatures: points(l.curvatures, 1, -1) }),
    ...(l.lift === undefined ? {} : { lift: values(l.lift, -1) }),
    ...(l.liftSlopes === undefined
      ? {}
      : { liftSlopes: values(l.liftSlopes, 1) }),
    ...(l.liftCurvatures === undefined
      ? {}
      : { liftCurvatures: values(l.liftCurvatures, -1) }),
    ...(l.frameSlopes === undefined
      ? {}
      : { frameSlopes: frame(l.frameSlopes, -1, -1, 1) }),
    ...(l.frameCurvatures === undefined
      ? {}
      : { frameCurvatures: frame(l.frameCurvatures, 1, 1, -1) }),
  };
}
