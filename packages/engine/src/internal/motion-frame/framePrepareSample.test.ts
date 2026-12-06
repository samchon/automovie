import type { IAutoMovieMotionFrameSample, IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { framePrepareSample } from "./framePrepareSample";
import type { AutoMovieEngineMotionFrame } from "../../motion/AutoMovieEngineMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function reader(entity: string, root: (t: number) => IAutoMovieRigidTransform, rate: (t: number) => IAutoMovieMotionFrameSample | null = () => null): AutoMovieEngineMotionFrame.IReader<unknown> {
  return {
    entity,
    root,
    link: () => root,
    site: () => root,
    segment: () => root,
    rate: () => rate,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
}

function scope(rate?: (t: number) => IAutoMovieMotionFrameSample | null): AutoMovieEngineMotionFrame.IScope<unknown> {
  return {
    actor: "actor",
    reader: (entity) => reader(entity, (t) => ({ position: { x: t * t, y: 0, z: 0 }, rotation: identity }), rate),
  };
}

describe("framePrepareSample", () => {
  test("differences a moving root centrally: x = t^2 reads 2 t and 2", () => {
    const root = { type: "root" as const };
    const sample = framePrepareSample(scope(), root)(root)(1.5);
    assert.equal(sample.transform.position.x, 2.25);
    assert.ok(Math.abs(sample.velocity.x - 3) < 1e-9);
    assert.ok(Math.abs(sample.acceleration.x - 2) < 1e-6);
  });

  test("prefers the reader's analytic rate and copies it", () => {
    const analytic: IAutoMovieMotionFrameSample = {
      transform: { position: { x: 7, y: 0, z: 0 }, rotation: identity },
      velocity: { x: 1, y: 2, z: 3 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
    };
    const root = { type: "root" as const };
    const sample = framePrepareSample(scope(() => analytic), root)(root)(0);
    assert.deepEqual(sample, analytic);
    assert.notEqual(sample.velocity, analytic.velocity);
  });

  test("reads a still target at rest", () => {
    const world: IAutoMovieMotionFrameTarget.IEntity = { type: "world", transform: { position: { x: 1, y: 0, z: 0 }, rotation: identity } };
    const sample = framePrepareSample(scope(), world)(world)(4);
    assert.deepEqual(sample.velocity, { x: 0, y: 0, z: 0 });
    assert.deepEqual(sample.acceleration, { x: 0, y: 0, z: 0 });
    assert.deepEqual(sample.transform.position, { x: 1, y: 0, z: 0 });
  });

  test("differences values that change over time: a world frame at x = 3 t moves at 3", () => {
    const world: IAutoMovieMotionFrameTarget.IEntity = { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity } };
    const values = (t: number): IAutoMovieMotionFrameTarget.IEntity => ({
      type: "world",
      transform: { position: { x: 3 * t, y: 0, z: 0 }, rotation: identity },
    });
    const sample = framePrepareSample(scope(), world)(values)(2);
    assert.ok(Math.abs(sample.velocity.x - 3) < 1e-9);
    assert.equal(sample.transform.position.x, 6);
  });
});
