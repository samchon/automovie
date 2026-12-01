import { IAutoMovieKeyframe } from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";

/*
 * Require four controls only for cubicBezier and restrict X controls to
 * inclusive[0,1].
 *
 * IsFiniteBezierTuple owns shape/finite admission before destructuring.
 *
 * Y controls may overshoot; non-cubic easing must carry null controls.
 *
 * The control tuple and exact bezier path preserve authored values without
 * clamping.
 *
 * Four control reads and fixed comparisons take constant work.
 *
 * Motion easing and the cubicBezier solver share the legal X-domain premise.
 *
 * Only diagnostic rows escape; no easing curve cache or sampler task is
 * retained.
 */
export function validateKeyframeBezier(
  kf: IAutoMovieKeyframe,
  kp: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (kf.easing !== "cubicBezier") {
    if (kf.bezier !== null)
      collector.push(
        "type",
        `${kp}.bezier`,
        "keyframe bezier controls are only valid for cubicBezier easing",
        kf.bezier,
      );
    return;
  }

  if (kf.bezier === null) {
    collector.push(
      "type",
      `${kp}.bezier`,
      "cubicBezier keyframes must carry four bezier control values",
      kf.bezier,
    );
    return;
  }

  // Control x's must lie in [0, 1], the CSS cubic-bezier constraint the easing
  // solver relies on (`cubicBezierEasing` documents that CSS-legal x's keep
  // x(s) monotone, so its Newton–bisection root-find is well-posed). An x
  // outside [0, 1] makes x(s) non-monotone: the solver returns whichever root
  // basin it lands in, a finite but wrong eased value the finiteness check
  // alone never catches (#1159). (y is unconstrained.)
  const [x1, , x2]: [number, number, number, number] = kf.bezier;
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1)
    collector.push(
      "range",
      `${kp}.bezier`,
      `cubicBezier control x's (x1, x2) must be within [0, 1] to keep the eased curve monotone, but were x1=${x1}, x2=${x2}`,
      kf.bezier,
    );
}
