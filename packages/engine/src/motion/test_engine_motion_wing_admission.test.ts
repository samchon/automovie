import { AutoMovieEngineMotionWing } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Pins wing input admission through the engine SDK.
 *
 * Scenarios:
 *
 * 1. A nonpositive size, rate, gravity, density, amplitude or duty refuses.
 * 2. A duty of 1 and amplitude of 180 are admitted at their upper boundaries.
 * 3. Bounding holds the wings folded between beats. Soaring holds spread wings.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public wing preparation for each admission domain.
 * @evidence contracts/development/testing.md#independent-expectations Uses the declared open and closed bounds and checks the refusal's offending axis.
 */
export function test_engine_motion_wing_admission(): void {
  const props: AutoMovieEngineMotionWing.IProps = {
    mass: 1,
    span: 1,
    area: 1,
    mode: "flapGlide",
    amplitude: 180,
    duty: 1,
  };
  TestValidator.predicate(
    "amplitude and duty include their upper boundaries",
    AutoMovieEngineMotionWing.prepare(props).success,
  );
  const requireRefusal: ReturnType<typeof refuse> = refuse(props);
  requireRefusal({ mass: 0 }, "size", "mass");
  requireRefusal({ span: 0 }, "size", "span");
  requireRefusal({ area: 0 }, "size", "area");
  requireRefusal({ gravity: 0 }, "frequency", "gravity");
  requireRefusal({ density: 0 }, "frequency", "density");
  requireRefusal({ frequency: 0 }, "frequency", "frequency");
  requireRefusal({ amplitude: 0 }, "amplitude", "amplitude");
  requireRefusal({ amplitude: 181 }, "amplitude", "amplitude");
  requireRefusal({ duty: 0 }, "duty", "duty");
  requireRefusal({ duty: 1.01 }, "duty", "duty");
  requireRefusal({ mode: "flapBound", duty: 0 }, "duty", "duty");
  const bound = AutoMovieEngineMotionWing.prepare({
    ...props,
    mode: "flapBound",
    frequency: 2,
    duty: 0.5,
  });
  TestValidator.predicate(
    "bounding spreads on the downstroke and holds the completed upstroke folded",
    bound.success &&
      bound.value.at(0.25).fold === 0 &&
      bound.value.at(0.5).fold === 1 &&
      bound.value.at(0.75).fold === 1 &&
      bound.value.turns(0.75) === 1,
  );
  const soar = AutoMovieEngineMotionWing.prepare({ ...props, mode: "soar" });
  TestValidator.predicate(
    "soaring holds the wings extended without a stroke",
    soar.success &&
      soar.value.frequency === 0 &&
      soar.value.turns(2) === 0 &&
      soar.value.at(2).fold === 0 &&
      soar.value.at(2).elevation === 0,
  );
}

/** Binds the common flyer for the refusal cases. */
function refuse(
  props: AutoMovieEngineMotionWing.IProps,
): (
  change: Partial<AutoMovieEngineMotionWing.IProps>,
  type: AutoMovieEngineMotionWing.RefusalKind,
  axis: string,
) => void {
  return (
    change: Partial<AutoMovieEngineMotionWing.IProps>,
    type: AutoMovieEngineMotionWing.RefusalKind,
    axis: string,
  ): void => {
    const result: ReturnType<typeof AutoMovieEngineMotionWing.prepare> =
      AutoMovieEngineMotionWing.prepare({ ...props, ...change });
    TestValidator.predicate(
      `${axis} refuses as ${type}`,
      !result.success && result.type === type && result.axis === axis,
    );
  };
}
