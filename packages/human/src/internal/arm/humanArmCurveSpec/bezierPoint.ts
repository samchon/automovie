import type { AutoMovieVector3Tuple, IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

import { bezierSpans } from "./bezierSpans";

export function bezierPoint(
  chain: IAutoMovieHumanArmCurveSpec.IBezierChain,
  u: number,
): AutoMovieVector3Tuple {
  const spans: number = bezierSpans(chain);
  const i: number = Math.min(spans - 1, Math.max(0, Math.floor(u)));
  const t: number = Math.min(1, Math.max(0, u - i));
  const p: AutoMovieVector3Tuple[] = [0, 1, 2, 3].map(
    (k: number): AutoMovieVector3Tuple =>
      chain.points[(3 * i + k) % chain.points.length]!,
  );
  function lerp(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }
  const a: AutoMovieVector3Tuple[] = [
    lerp(p[0]!, p[1]!),
    lerp(p[1]!, p[2]!),
    lerp(p[2]!, p[3]!),
  ];
  const b: AutoMovieVector3Tuple[] = [lerp(a[0]!, a[1]!), lerp(a[1]!, a[2]!)];
  return lerp(b[0]!, b[1]!);
}
