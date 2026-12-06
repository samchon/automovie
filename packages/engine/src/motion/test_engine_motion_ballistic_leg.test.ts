import { AutoMovieEngineMotionBallistic } from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A placed ballistic leg advances in physical seconds.
 *
 * Scenarios:
 *
 * 1. Release at action second 3 places at film second 11. The film scope
 *    ends at 12, and a half-second of flight uses unchanged gravity.
 * 2. A 180-degree-per-second roll about body +Z gives a half-time quarter
 *    turn. A launch rotated 90 degrees about X takes the axis to world -Y.
 * 3. Exact endpoints retain rates. Outside reads hold with zero rates.
 * 4. A zero-duration fixed leg keeps the launch pose. The typed refusals
 *    distinguish a release outside scope, an invalid extent, unsupported
 *    attitude, positive drag and placement below clock resolution.
 *
 * @evidence contracts/development/testing.md#independent-expectations The expected positions and rates follow from four metres per second along X, five along Y and ten metres per second squared downward. Quaternion components follow from two right-angle axis rotations.
 */
export function test_engine_motion_ballistic_leg(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const eps: number = 1e-12;
  const projectile: IAutoMovieProjectile = {
    origin: { x: 1, y: 2, z: 3 },
    velocity: { x: 4, y: 5, z: 6 },
    gravity: { x: 0, y: -10, z: 0 },
    attitude: {
      kind: "spin",
      axis: { x: 0, y: 0, z: 2 },
      rate: 180,
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
  const input: AutoMovieEngineMotionBallistic.IFlightLegInput = {
    projectile,
    radius: 0.125,
    scope: { start: 2, end: 3.5 },
    time: 3,
    placement: { offset: 5, scale: 2 },
    end: Infinity,
  };
  const prepared = AutoMovieEngineMotionBallistic.prepareFlight(input);
  if (!prepared.success) throw new Error(prepared.fix);
  const { placement, interval, at }: AutoMovieEngineMotionBallistic.IFlightLeg =
    prepared.value;
  TestValidator.equals(
    "physical clock and clipped scope",
    { placement, interval },
    {
      placement: { offset: 11, scale: 1 },
      interval: { start: 0, end: 1 },
    },
  );
  const terminal: AutoMovieEngineMotionBallistic.IFlightLegState = at(1);
  const half: AutoMovieEngineMotionBallistic.IFlightLegState = at(0.5);
  TestValidator.predicate(
    "half-second position, velocity and fixed-axis spin",
    vclose(half.position, { x: 3, y: 3.25, z: 6 }, eps) &&
      vclose(half.velocity, { x: 4, y: 0, z: 6 }, eps) &&
      vclose(half.angularVelocity!, { x: 0, y: -Math.PI, z: 0 }, eps) &&
      qclose(half.rotation!, { x: 0.5, y: -0.5, z: 0.5, w: 0.5 }, eps),
  );

  const pre: AutoMovieEngineMotionBallistic.IFlightLegState = at(-Infinity);
  const post: AutoMovieEngineMotionBallistic.IFlightLegState = at(Infinity);
  TestValidator.predicate(
    "exact endpoints and outside holds",
    vclose(at(0).velocity, projectile.velocity, eps) &&
      vclose(terminal.position, { x: 5, y: 2, z: 9 }, eps) &&
      vclose(terminal.velocity, { x: 4, y: -5, z: 6 }, eps) &&
      vclose(pre.position, projectile.origin, eps) &&
      vclose(post.position, terminal.position, eps) &&
      vclose(pre.velocity, zero, eps) &&
      vclose(post.velocity, zero, eps) &&
      vclose(pre.angularVelocity!, zero, eps) &&
      vclose(post.angularVelocity!, zero, eps),
  );
  projectile.origin.x = 100;
  half.position.y = 100;
  TestValidator.predicate(
    "shuffled reads return fresh values from the bound launch",
    vclose(at(0.5).position, { x: 3, y: 3.25, z: 6 }, eps) &&
      vclose(at(0).position, { x: 1, y: 2, z: 3 }, eps),
  );

  const fixed = AutoMovieEngineMotionBallistic.prepareFlight({
    ...input,
    time: input.scope.end,
    projectile: { ...projectile, attitude: { kind: "fixed" } },
  });
  TestValidator.predicate(
    "zero-duration fixed leg retains rates at its one physical instant",
    fixed.success &&
      fixed.value.interval.end === 0 &&
      qclose(fixed.value.at(0).rotation!, { x: 0, y: 0, z: 0, w: 1 }, eps) &&
      vclose(fixed.value.at(0).velocity, projectile.velocity, eps) &&
      vclose(fixed.value.at(Infinity).velocity, zero, eps),
  );

  function refusal(
    input: AutoMovieEngineMotionBallistic.IFlightLegInput,
  ): string {
    const result = AutoMovieEngineMotionBallistic.prepareFlight(input);
    return result.success ? "prepared" : result.type;
  }
  TestValidator.equals(
    "preparation refusals identify their conditions",
    [
      refusal({ ...input, time: 1 }),
      refusal({ ...input, radius: -1 }),
      refusal({
        ...input,
        projectile: { ...projectile, attitude: { kind: "velocity" } },
      }),
      refusal({
        ...input,
        projectile: {
          ...projectile,
          drag: { coefficient: 1, mass: 1, area: 1 },
        },
      }),
      refusal({ ...input, placement: { offset: 2 ** 56, scale: 2 } }),
    ],
    ["span", "extent", "attitude", "drag", "resolution"],
  );
}
