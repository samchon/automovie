import {
  AutoMovieEngineMotionOrbit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins quadratic landing guidance and admission over the whole burn.
 *
 * Scenarios:
 * 1. A cubic approach reaches its pad with zero velocity and acceleration.
 * 2. Thrust aligns with +Y during the burn and vanishes after touchdown.
 * 3. A thrust maximum between endpoints, excess tilt, ground penetration and
 *    a non-increasing burn window refuse on the corresponding axes.
 * 4. An early graze refuses, and a positive lift preserves terminal contact.
 * 5. Finite inputs that overflow position or thrust coefficients refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public landing planner, its timed frame and its thrust reader, including preparation refusals.
 * @evidence contracts/development/testing.md#independent-expectations The accepted position is pad plus (2, 8, 0) times the cube of remaining half-seconds. The thrust refusal adds 6u(1-u) to gravity. The grazing height is u(2u-1)^2(4u+1), with u the seconds remaining.
 * @evidence contracts/development/common.md#meaningful-documentation Names the trajectory, frame, interval bounds and independent fixture law.
 */
export function test_engine_motion_orbit_land(): void {
  const props: AutoMovieEngineMotionOrbit.ILanding = {
    start: 10,
    touchdown: 12,
    from: {
      position: { x: 5, y: 10, z: 1 },
      velocity: { x: -3, y: -12, z: 0 },
    },
    pad: { x: 3, y: 2, z: 1 },
    sink: 0,
    minimum: 10,
    maximum: 23,
    tilt: 10,
    gravity: 10,
  };
  const result: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land(props);
  if (result.success === false)
    throw new Error(`Landing refused on ${result.axis}`);
  const plan: AutoMovieEngineMotionOrbit.ILandingPlan = result.value;
  const midpoint: IAutoMovieMotionFrameSample = plan.at(11);
  TestValidator.predicate(
    "midpoint position",
    vclose(midpoint.transform.position, { x: 3.25, y: 3, z: 1 }, 1e-12),
  );
  TestValidator.predicate(
    "midpoint velocity",
    vclose(midpoint.velocity, { x: -0.75, y: -3, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "midpoint acceleration",
    vclose(midpoint.acceleration, { x: 1.5, y: 6, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "midpoint thrust",
    vclose(plan.thrust(11), { x: 1.5, y: 16, z: 0 }, 1e-12),
  );
  const thrustLength: number = Math.hypot(1.5, 16);
  TestValidator.predicate(
    "body up follows thrust",
    vclose(
      AutoMovieEngineQuaternion.rotateVector(midpoint.transform.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 1.5 / thrustLength, y: 16 / thrustLength, z: 0 },
      1e-12,
    ),
  );
  const touchdown: IAutoMovieMotionFrameSample = plan.at(12);
  TestValidator.predicate(
    "touchdown position",
    vclose(touchdown.transform.position, props.pad, 1e-12),
  );
  TestValidator.predicate(
    "touchdown velocity",
    vclose(touchdown.velocity, { x: 0, y: 0, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "touchdown acceleration",
    vclose(touchdown.acceleration, { x: 0, y: 0, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "thrust after touchdown",
    vclose(plan.thrust(13), { x: 0, y: 0, z: 0 }, 1e-12),
  );

  function refuse(
    input: AutoMovieEngineMotionOrbit.ILanding,
    kind: AutoMovieEngineMotionOrbit.RefusalKind,
    axis: string,
  ): void {
    const rejection: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
      AutoMovieEngineMotionOrbit.land(input);
    TestValidator.predicate(
      `refuse ${kind} on ${axis}`,
      rejection.success === false &&
        rejection.type === kind &&
        rejection.axis === axis,
    );
  }
  refuse(
    {
      ...props,
      maximum: 11,
      from: { position: { x: 3, y: 4, z: 1 }, velocity: { x: 0, y: -2, z: 0 } },
    },
    "thrust",
    "touchdown",
  );
  refuse({ ...props, tilt: 3 }, "tilt", "touchdown");
  refuse(
    {
      ...props,
      from: {
        position: { x: 3, y: 3, z: 1 },
        velocity: { x: 0, y: -10, z: 0 },
      },
    },
    "ground",
    "from",
  );
  refuse({ ...props, touchdown: props.start }, "time", "touchdown");

  const grazing: AutoMovieEngineMotionOrbit.ILanding = {
    ...props,
    start: 0,
    touchdown: 1,
    pad: { x: 0, y: 0, z: 0 },
    from: {
      position: { x: 0, y: 5, z: 0 },
      velocity: { x: 0, y: -29, z: 0 },
    },
    sink: 1,
    minimum: 3,
    maximum: 130,
  };
  const early: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land(grazing);
  const positionOverflow: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land({
      ...props,
      from: { ...props.from, position: { ...props.from.position, x: 1e308 } },
    });
  const thrustOverflow: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land({
      ...props,
      maximum: 1e200,
      gravity: 1e200,
    });
  TestValidator.equals(
    "continuous ground and arithmetic refusal kinds",
    ["ground", "precision", "precision"],
    [early, positionOverflow, thrustOverflow].map(
      (outcome: ReturnType<typeof AutoMovieEngineMotionOrbit.land>): string =>
        outcome.success ? "admitted" : outcome.type,
    ),
  );
  if (early.success || positionOverflow.success || thrustOverflow.success)
    throw new Error("Expected all three landing refusals");
  TestValidator.predicate(
    "premature contact at zero clearance",
    early.axis === "from" &&
      nclose(early.value, 0, 1e-12) &&
      early.feasible?.minimum === 0 &&
      early.feasible.unit === "m",
  );
  TestValidator.predicate(
    "arithmetic refusals name the burn boundary",
    positionOverflow.axis === "touchdown" &&
      positionOverflow.value === props.touchdown &&
      thrustOverflow.axis === "touchdown" &&
      thrustOverflow.value === props.touchdown,
  );

  const lift: number = 2 ** -40;
  const raised: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land({
      ...grazing,
      from: {
        position: { x: 0, y: 5 + lift, z: 0 },
        velocity: { x: 0, y: -29 - lift, z: 0 },
      },
      sink: 1 + lift,
    });
  if (raised.success === false)
    throw new Error(`Positive clearance refused on ${raised.axis}`);
  TestValidator.predicate(
    "strictly positive clearance at the former graze",
    nclose(raised.value.at(0.5).transform.position.y, lift / 2, 1e-15),
  );
  const landing: IAutoMovieMotionFrameSample = raised.value.at(1);
  TestValidator.predicate(
    "terminal contact retains the nonzero sink",
    vclose(landing.transform.position, grazing.pad, 1e-12) &&
      nclose(landing.velocity.y, -1 - lift, 1e-15) &&
      vclose(landing.acceleration, { x: 0, y: 0, z: 0 }, 1e-12),
  );
}
