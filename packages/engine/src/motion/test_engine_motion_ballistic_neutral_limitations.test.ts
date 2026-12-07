import { AutoMovieEngineMotionBallistic } from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { assert } from "../../../../test/src/support/unit";

/**
 * Ballistic preparation reports missing scene bindings and drag producers.
 *
 * Scenarios:
 *
 * 1. A zero launch speed is refused before a target binding is needed. A
 *    positive speed is refused for missing binding before reading the target.
 * 2. Round shapes, collider callbacks, hits and continuation segments lack
 *    the scene provenance needed for touch, contact and rebound.
 * 3. Drag outside the supported radius, environment, attitude or elapsed
 *    span fails during preparation.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public preparation entries with minimal in-memory data and checks the returned refusal or exception type.
 * @evidence contracts/development/testing.md#independent-expectations Plain geometry and hit records carry no scene provenance. The callbacks throw if evaluated. Each drag case changes only the unsupported input.
 * @evidence contracts/development/common.md#meaningful-documentation Names the data or producer required at each boundary.
 */
export function test_engine_motion_ballistic_neutral_limitations(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const projectile: IAutoMovieProjectile = {
    origin: zero,
    velocity: { x: 2, y: 0, z: 0 },
    gravity: zero,
  };
  function unread(): never {
    throw new Error("A refused request read unbound scene data.");
  }

  for (const speed of [0, 2]) {
    const result: ReturnType<typeof AutoMovieEngineMotionBallistic.aim> =
      AutoMovieEngineMotionBallistic.aim({
        origin: zero,
        gravity: zero,
        target: unread,
        speed,
      });
    const axis: "speed" | "target" = speed === 0 ? "speed" : "target";
    TestValidator.predicate(
      `typed ${axis} refusal`,
      !result.success && result.type === axis && result.axis === axis,
    );
  }

  const pose: IAutoMovieRigidTransform = {
    position: zero,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const collider: IAutoMovieProjectileFirstContact.ICollider = {
    id: "round-prop",
    nearest: unread,
  };
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.touch({
        ...projectile,
        radius: 0.1,
        shape: {
          kind: "sphere",
          id: collider.id,
          material: "rubber",
          transform: pose,
          radius: 0.1,
        },
        pose,
        span: 1,
      }),
    { name: "TypeError", message: /scene-bound prop collider/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.contact(
        projectile,
        [collider],
        { start: 0, end: 1 },
        { radius: 0.1, thickness: 0.1 },
      ),
    { name: "TypeError", message: /scene-bound prop flight/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.rebound(
        projectile,
        { time: 0, point: zero, normal: up, collider: collider.id },
        { kind: "bounce", restitution: 0.8, friction: 0 },
      ),
    { name: "TypeError", message: /scene-bound contact witness/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.prepareReboundAt({
        kind: "rest",
        start: 0,
        position: zero,
      }),
    { name: "TypeError", message: /scene-bound continuation/ },
  );

  const drag: IAutoMovieProjectile.IDrag = {
    coefficient: 1,
    area: 1,
    density: 1,
    mass: 1,
  };
  const flight: AutoMovieEngineMotionBallistic.IFlight = {
    ...projectile,
    drag,
    radius: 0.1,
    end: 0.5,
  };
  assert.throws(
    () => AutoMovieEngineMotionBallistic.prepare({ ...flight, radius: 0 }),
    { name: "RangeError", message: /positive radius/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.prepare({
        ...flight,
        impacts: [{ point: zero, normal: up, restitution: 0.8 }],
      }),
    { name: "RangeError", message: /prepared plane impacts/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.prepare({
        ...flight,
        drag: { ...drag, wind: unread },
      }),
    { name: "RangeError", message: /still air/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.prepare({
        ...flight,
        spin: { angular: up, gyration: 2 / 5, mass: 1 },
      }),
    { name: "RangeError", message: /Magnus lift/ },
  );
  assert.throws(
    () =>
      AutoMovieEngineMotionBallistic.prepare({
        ...flight,
        attitude: { kind: "spin", axis: up, rate: 10 },
      }),
    { name: "RangeError", message: /fixed visual attitude/ },
  );
  assert.throws(
    () => AutoMovieEngineMotionBallistic.prepare({ ...flight, end: 1e6 }),
    { name: "RangeError", message: /prepared interval/ },
  );
}
