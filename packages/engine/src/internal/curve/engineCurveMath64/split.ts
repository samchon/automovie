import type { AutoMovieVector3Tuple, IAutoMovieCurveMath64 } from "@automovie/interface";

import { clone } from "./clone";
import { add } from "./add";
import { scale } from "./scale";
import { mix } from "./mix";

/**
 * Subdivide a cubic by de Casteljau at `t`.
 *
 * `affine` selects the blend operation order.
 */
export function split(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
  affine: boolean = false,
): [IAutoMovieCurveMath64.Span, IAutoMovieCurveMath64.Span] {
  function blend(
    p: AutoMovieVector3Tuple,
    q: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return affine ? mix(p, q, t) : add(scale(p, 1 - t), scale(q, t));
  }
  const b: AutoMovieVector3Tuple[] = [
    blend(a[0]!, a[1]!),
    blend(a[1]!, a[2]!),
    blend(a[2]!, a[3]!),
  ];
  const c: AutoMovieVector3Tuple[] = [
    blend(b[0]!, b[1]!),
    blend(b[1]!, b[2]!),
  ];
  const d: AutoMovieVector3Tuple = blend(c[0]!, c[1]!);
  return [
    [clone(a[0]!), b[0]!, c[0]!, d],
    [clone(d), c[1]!, b[2]!, clone(a[3]!)],
  ];
}
