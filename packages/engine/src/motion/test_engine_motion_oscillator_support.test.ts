import { AutoMovieEngineMotionOscillator } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A loaded spring keeps the actual incoming speed, admits its deepest point,
 * and holds the static compression as time tends to infinity.
 *
 * Scenarios:
 * 1. At 10 rad/s under 10 m/s², the static depth is 0.1 m. A 4 m/s impact
 *    follows the critically damped displacement and derivative, with its
 *    greatest depth at 2/15 s. Reading later and then earlier is repeatable.
 * 2. With zero arrival speed the depth increases towards the static value.
 * 3. A shallow material bottoms out, and a fast release that would need an
 *    attractive normal force refuses even with enough depth.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the touchdown, peak, static load and independent limits.
 * @evidence contracts/development/testing.md#behavioral-verification Reads positions and velocities on the public prepared response, and distinguishes bottoming out from separation.
 * @evidence contracts/development/testing.md#independent-expectations Uses the exact critical oscillator solution under a constant load and its derivative.
 */
export function test_engine_motion_oscillator_support(): void {
  const props: AutoMovieEngineMotionOscillator.ISupport = {
    frequency: 10 / (2 * Math.PI),
    speed: 4,
    acceleration: 10,
    travel: 0.2,
  };
  const result: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareSupport> =
    AutoMovieEngineMotionOscillator.prepareSupport(props);
  TestValidator.predicate(
    "the sustained, compressive response is admitted",
    result.success,
  );
  if (!result.success) return;

  const peakTime: number = 2 / 15;
  TestValidator.predicate("the peak is one plus its decaying overshoot", nclose(
    result.peak, 0.1 + 0.3 * Math.exp(-4 / 3), 1e-12,
  ) && nclose(result.at(peakTime).speed, 0, 1e-12));
  for (const t of [0.3, 0, peakTime, 0.1, 0.3]) {
    const sample: AutoMovieEngineMotionOscillator.ISupportSample = result.at(t);
    const decayed: number = Math.exp(-10 * t);
    TestValidator.predicate(`critical support at ${t} s`,
      nclose(sample.depth, 0.1 + (3 * t - 0.1) * decayed, 1e-12) &&
      nclose(sample.speed, (4 - 30 * t) * decayed, 1e-12));
  }
  TestValidator.predicate("the long-time state keeps the static load", nclose(
    result.at(Infinity).depth, 0.1, 1e-12,
  ) && nclose(result.at(Infinity).speed, 0, 1e-12));

  const slow: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareSupport> =
    AutoMovieEngineMotionOscillator.prepareSupport({ ...props, speed: 0 });
  TestValidator.predicate("a static load settles monotonically from zero speed", slow.success &&
    nclose(slow.peak, 0.1, 1e-12) && nclose(slow.at(0.1).depth, 0.1 - 0.2 / Math.E, 1e-12));
  const shallow: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareSupport> =
    AutoMovieEngineMotionOscillator.prepareSupport({ ...props, travel: 0.15 });
  TestValidator.predicate(
    "limited material travel refuses",
    !shallow.success && shallow.type === "travel",
  );
  const pulls: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareSupport> =
    AutoMovieEngineMotionOscillator.prepareSupport({
      ...props,
      speed: 30,
      travel: 2,
    });
  TestValidator.predicate(
    "a tensile normal force refuses",
    !pulls.success && pulls.type === "separation",
  );
}
