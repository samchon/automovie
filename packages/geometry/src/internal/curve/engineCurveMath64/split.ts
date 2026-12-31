import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { clone } from "./clone";
import { mix } from "./mix";

/**
 * Subdivide a cubic by de Casteljau at `t`.
 *
 * `affine` selects the blend operation order.
 */
export function split(
  a: readonly Readonly<AutoMovieVector3Tuple>[],
  t: number,
  affine: boolean = false,
): [IAutoMovieCurveMath64.Span, IAutoMovieCurveMath64.Span] {
  function blend(
    p: Readonly<AutoMovieVector3Tuple>,
    q: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    if (affine) return mix(p, q, t);
    const s: number = 1 - t;
    return [s * p[0] + t * q[0], s * p[1] + t * q[1], s * p[2] + t * q[2]];
  }
  const b: AutoMovieVector3Tuple[] = [
    blend(a[0]!, a[1]!),
    blend(a[1]!, a[2]!),
    blend(a[2]!, a[3]!),
  ];
  const c: AutoMovieVector3Tuple[] = [blend(b[0]!, b[1]!), blend(b[1]!, b[2]!)];
  const d: AutoMovieVector3Tuple = blend(c[0]!, c[1]!);
  return [
    [clone(a[0]!), b[0]!, c[0]!, d],
    [clone(d), c[1]!, b[2]!, clone(a[3]!)],
  ];
}
