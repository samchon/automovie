import { AutoMovieCoreCurveMath64 } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmCurveSpec,
} from "@automovie/interface";

import { humanArmCurveSpecBezierSpans } from "./humanArmCurveSpecBezierSpans";

/**
 * Point of a cubic Bézier chain at chain parameter `u = i + t` by de
 * Casteljau's algorithm; `u` is clamped to the chain's span range.
 */
export function humanArmCurveSpecBezierPoint(
  chain: IAutoMovieHumanArmCurveSpec.IBezierChain,
  u: number,
): AutoMovieVector3Tuple {
  const spans: number = humanArmCurveSpecBezierSpans(chain);
  const i: number = Math.min(spans - 1, Math.max(0, Math.floor(u)));
  const t: number = Math.min(1, Math.max(0, u - i));
  const p: AutoMovieVector3Tuple[] = [0, 1, 2, 3].map(
    (k: number): AutoMovieVector3Tuple =>
      chain.points[(3 * i + k) % chain.points.length]!,
  );
  const a: AutoMovieVector3Tuple[] = [
    AutoMovieCoreCurveMath64.mix(p[0]!, p[1]!, t),
    AutoMovieCoreCurveMath64.mix(p[1]!, p[2]!, t),
    AutoMovieCoreCurveMath64.mix(p[2]!, p[3]!, t),
  ];
  const b: AutoMovieVector3Tuple[] = [
    AutoMovieCoreCurveMath64.mix(a[0]!, a[1]!, t),
    AutoMovieCoreCurveMath64.mix(a[1]!, a[2]!, t),
  ];
  return AutoMovieCoreCurveMath64.mix(b[0]!, b[1]!, t);
}
