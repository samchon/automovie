import { AutoMovieEngineMotionWing } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins wingbeat estimates, stroke timing, and held poses through the engine SDK.
 *
 * Scenarios:
 *
 * 1. Pennycuick's 1990 estimate for the pigeon dimensions in
 *    "The role of wingbeat frequency and amplitude in flight power", table 1.
 * 2. The quarter-period and half-period positions of a 2 Hz harmonic stroke.
 * 3. A horizontal hover stroke and an extended glide at rest.
 * 4. A full beat followed by a pause, sampled across two cycles out of order.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public wing preparation and its returned readers with in-memory inputs.
 * @evidence contracts/development/testing.md#independent-expectations Uses measured pigeon dimensions and checks cosine extrema, quarter beats and the authored duty ratio.
 */
export function test_engine_motion_wing(): void {
  const pigeon: AutoMovieEngineMotionWing.IProps = {
    mass: 0.456,
    span: 0.647,
    area: 0.064,
    mode: "flap",
    amplitude: 80,
    duty: 0.5,
  };
  const estimate: AutoMovieEngineMotionWing.IPrepared = prepare(pigeon);
  TestValidator.predicate(
    "the pigeon estimate is in beats per second",
    nclose(estimate.frequency, 7.476145364244, 1e-10),
  );

  const flight: AutoMovieEngineMotionWing.IPrepared = prepare({
    ...pigeon,
    frequency: 2,
  });
  TestValidator.predicate(
    "the stroke starts at the top and reaches the bottom halfway through a beat",
    nclose(flight.period, 0.5, 1e-12) &&
      nclose(flight.at(-1).elevation, 40, 1e-12) &&
      nclose(flight.at(0.125).elevation, 0, 1e-12) &&
      nclose(flight.at(0.25).elevation, -40, 1e-12) &&
      nclose(flight.turns(0.75), 1.5, 1e-12),
  );

  const hover: AutoMovieEngineMotionWing.IPrepared = prepare({
    ...pigeon,
    mode: "hover",
    frequency: 2,
  });
  TestValidator.predicate(
    "hover sweeps horizontally",
    nclose(hover.at(0).sweep, 40, 1e-12) &&
      nclose(hover.at(0.25).sweep, -40, 1e-12) &&
      nclose(hover.at(0.25).elevation, 0, 1e-12),
  );
  const glide: AutoMovieEngineMotionWing.IPrepared = prepare({
    ...pigeon,
    mode: "glide",
  });
  glide.at(2).fold = 1;
  const gliding: AutoMovieEngineMotionWing.IState = glide.at(1);
  TestValidator.predicate(
    "a glide holds an extended, neutral pose and accumulates no beats",
    glide.frequency === 0 &&
      glide.period === Infinity &&
      glide.turns(5) === 0 &&
      gliding.fold === 0 &&
      gliding.pitch === 0 &&
      gliding.elevation === 0 &&
      gliding.sweep === 0 &&
      gliding.heave === 0,
  );

  const flapGlide: AutoMovieEngineMotionWing.IPrepared = prepare({
    ...pigeon,
    mode: "flapGlide",
    frequency: 2,
  });
  TestValidator.predicate(
    "a pause holds the positive reversal without counting the pause as a beat",
    nclose(flapGlide.period, 1, 1e-12) &&
      nclose(flapGlide.turns(1.25), 1.5, 1e-12) &&
      nclose(flapGlide.turns(0.5), 1, 1e-12) &&
      nclose(flapGlide.turns(0.75), 1, 1e-12) &&
      nclose(flapGlide.at(1.25).elevation, -40, 1e-12) &&
      nclose(flapGlide.at(0.75).elevation, 40, 1e-12) &&
      nclose(flapGlide.at(1).elevation, 40, 1e-12) &&
      nclose(flapGlide.at(0.5).elevation, 40, 1e-12),
  );
}

/** Unwraps a wing plan for known admissible fixtures. */
function prepare(
  props: AutoMovieEngineMotionWing.IProps,
): AutoMovieEngineMotionWing.IPrepared {
  const result: ReturnType<typeof AutoMovieEngineMotionWing.prepare> =
    AutoMovieEngineMotionWing.prepare(props);
  if (!result.success) throw new Error(result.fix);
  return result.value;
}
