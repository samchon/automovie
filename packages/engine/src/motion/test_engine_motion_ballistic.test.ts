import { AutoMovieEngineMotionBallistic } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";

/**
 * `AutoMovieEngineMotionBallistic` reads a ball's flight in closed form.
 *
 * Scenarios:
 *
 * 1. A ball of radius 0.12 m dropped from rest with its underside 1.8 m above
 *    a floor of restitution 0.767 (FIBA's 1,035-1,085 mm rebound band) meets
 *    it at sqrt(3.6 / g) and its underside rises again to 0.767^2 x 1.8 m.
 * 2. A centre falling from rest at 3.5 m crosses a hoop plane at 3.041 m,
 *    going down along its centre line, at sqrt(0.918 / g); a gate crossed
 *    upward or beside the ring is not scored.
 * 3. A point 0.05 m above a rim of radius 0.2286 m and section 0.008 m stands
 *    0.042 m off it.
 * 4. The least-speed launch over 10 m on the level under g = 9.81 is
 *    sqrt(98.1) m/s at 45 degrees, landing at the target after 10 / (v cos
 *    45).
 * 5. A coast at 2 m/s against k = 0.5 per metre after 1 s is at 1 m/s and
 *    ln 2 / 0.5 m along.
 * 6. A ball held 0.1 m along +X from a palm moving at 1 m/s along +X and
 *    turning at 2 rad/s about +Z leaves at (1, 0.2, 0) m/s.
 * 7. A fixed visual rotation survives a plane rebound and zero drag uses
 *    the same drop and rebound times.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads ballistic states and impact times from the public drop, gate and release operations.
 * @evidence contracts/development/testing.md#independent-expectations Uses the drop parabola, the specified restitution, the free coast solution and the rigid point velocity.
 * @evidence contracts/development/common.md#meaningful-documentation Names the dimensions, flight events and independently specified rotation.
 */
export function test_engine_motion_ballistic(): void {
  const g: number = 9.80665;
  const gravity: IAutoMovieVector3 = { x: 0, y: -g, z: 0 };

  // 1.
  const drop: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin: { x: 0, y: 1.92, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      gravity,
      radius: 0.12,
      end: 3,
      impacts: [
        {
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          restitution: 0.767,
        },
      ],
    });
  const touch: number = Math.sqrt(3.6 / g);
  const rebound: number = 0.767 * Math.sqrt(2 * g * 1.8);
  const peak: number = touch + rebound / g;
  TestValidator.predicate(
    "the drop rebounds to e^2 of its height",
    drop.impacts.length >= 1 &&
      Math.abs(drop.impacts[0]!.time - touch) <= 1e-12 &&
      Math.abs(drop.at(peak).position.y - 0.12 - 0.767 ** 2 * 1.8) <= 1e-9,
  );

  // 2.
  const fall: number | null = AutoMovieEngineMotionBallistic.prepareGate(
    gravity,
    0.12,
    {
      centre: { x: 0, y: 3.041, z: 0 },
      normal: { x: 0, y: -1, z: 0 },
      radius: 0.2286,
    },
    2,
  )({ x: 0, y: 3.5, z: 0 }, { x: 0, y: 0, z: 0 });
  TestValidator.predicate(
    "a ball falling through the hoop scores at its crossing",
    fall !== null &&
      Math.abs(fall - Math.sqrt(0.918 / g)) <= 1e-12 &&
      AutoMovieEngineMotionBallistic.prepareGate(
        gravity,
        0.12,
        {
          centre: { x: 0, y: 3.041, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          radius: 0.2286,
        },
        2,
      )({ x: 0, y: 3.5, z: 0 }, { x: 0, y: 0, z: 0 }) === null &&
      AutoMovieEngineMotionBallistic.prepareGate(
        gravity,
        0.12,
        {
          centre: { x: 0, y: 3.041, z: 0 },
          normal: { x: 0, y: -1, z: 0 },
          radius: 0.2286,
        },
        2,
      )({ x: 0.2, y: 3.5, z: 0 }, { x: 0, y: 0, z: 0 }) === null,
  );
  let originReads: number = 0;
  const opposite: number | null = AutoMovieEngineMotionBallistic.prepareGate(
    { x: 0, y: 0, z: 0 },
    0.12,
    {
      centre: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      radius: 0.2286,
    },
    2,
  )(
    {
      get x(): number {
        ++originReads;
        return 0;
      },
      y: 1,
      z: 0,
    },
    { x: 0, y: -1, z: 0 },
  );
  TestValidator.predicate(
    "the opposite crossing rejects before reading the position again",
    opposite === null && originReads === 1,
  );

  // 3.
  TestValidator.predicate(
    "a point above the rim stands off its section",
    Math.abs(
      AutoMovieEngineMotionBallistic.prepareTorusDistance({
        centre: { x: 0, y: 0, z: 0 },
        axis: { x: 0, y: 1, z: 0 },
        major: 0.2286,
        minor: 0.008,
      })({ x: 0.2286, y: 0.05, z: 0 }) - 0.042,
    ) <= 1e-12,
  );

  // 4.
  const launch: AutoMovieEngineMotionBallistic.ILaunch | null =
    AutoMovieEngineMotionBallistic.prepareLeastSpeed({ x: 0, y: -9.81, z: 0 })(
      { x: 0, y: 0, z: 0 },
      { x: 10, y: 0, z: 0 },
    );
  const speed: number = Math.sqrt(98.1);
  TestValidator.predicate(
    "the least-speed launch on the level is at 45 degrees",
    launch !== null &&
      Math.abs(Math.hypot(launch.velocity.x, launch.velocity.y) - speed) <=
        1e-9 &&
      Math.abs(launch.velocity.x - launch.velocity.y) <= 1e-9 &&
      Math.abs(launch.time - 10 / (speed * Math.SQRT1_2)) <= 1e-9,
  );

  // 5.
  const coast: AutoMovieEngineMotionBallistic.ICoast =
    AutoMovieEngineMotionBallistic.prepareDragCoast(2, 0.5)(1);
  TestValidator.predicate(
    "a drag coast halves its speed in a second here",
    Math.abs(coast.speed - 1) <= 1e-12 &&
      Math.abs(coast.distance - Math.log(2) / 0.5) <= 1e-12,
  );

  // 6.
  const released: AutoMovieEngineMotionBallistic.IState =
    AutoMovieEngineMotionBallistic.release(
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 0.1, y: 0, z: 0 },
    );
  TestValidator.predicate(
    "a held ball leaves at the palm's rate plus its turn",
    Math.abs(released.velocity.x - 1) <= 1e-12 &&
      Math.abs(released.velocity.y - 0.2) <= 1e-12 &&
      released.velocity.z === 0 &&
      Math.abs(released.position.x - 0.1) <= 1e-12,
  );

  // 7.
  const fixed: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  const painted = AutoMovieEngineMotionBallistic.prepare({
    origin: { x: 0, y: 1.92, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    gravity,
    radius: 0.12,
    end: 3,
    drag: { coefficient: 0, area: 1, mass: 1 },
    attitude: { kind: "fixed", rotation: fixed },
    impacts: [
      {
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        restitution: 0.767,
      },
    ],
  });
  fixed.y = 0;
  painted.at(touch).rotation!.y = 0;
  TestValidator.predicate(
    "painted ball keeps its authored frame through the rebound",
    () =>
      Math.abs(painted.impacts[0]!.time - touch) <= 1e-12 &&
      Math.abs(painted.at(peak).position.y - drop.at(peak).position.y) <= 1e-12 &&
      qclose(painted.at(peak).rotation!, { x: 0, y: 1, z: 0, w: 0 }, 1e-12),
  );
}
