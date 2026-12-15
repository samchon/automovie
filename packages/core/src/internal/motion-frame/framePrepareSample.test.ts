import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameSample, IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";

import { MOTION_TRAJECTORY_INTEGRATION_STEP as STEP } from "../motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP";
import { framePrepareSample } from "./framePrepareSample";
import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function reader(entity: string, root: (t: number) => IAutoMovieRigidTransform, rate: (t: number) => IAutoMovieMotionFrameSample | null = () => null): AutoMovieCoreMotionFrame.IReader<unknown> {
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

function scope(rate?: (t: number) => IAutoMovieMotionFrameSample | null): AutoMovieCoreMotionFrame.IScope<unknown> {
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

  test("keeps a turned world frame stationary", () => {
    const transform: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
    };
    const target = { type: "world", transform } as const;
    const still = framePrepareSample(scope(), target)(target)(4);
    assert.deepEqual(still.transform.position, transform.position);
    assert.ok(qclose(still.transform.rotation, transform.rotation));
    assert.deepEqual(still.angularVelocity, { x: 0, y: 0, z: 0 });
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

describe("framePrepareSample on a circling root", () => {
  // A cart circles at radius 3 m and 0.8 rad/s, facing along its tangent.
  const radius: number = 3;
  const rate: number = 0.8;
  const root = { type: "root", entity: "cart" } as const;

  function circle(t: number, r: number = radius): IAutoMovieMotionFrameSample {
    const angle: number = rate * t;
    const cos: number = Math.cos(angle);
    const sin: number = Math.sin(angle);
    return {
      transform: {
        position: { x: r * cos, y: 0, z: r * sin },
        rotation: { x: 0, y: -Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
      },
      velocity: { x: -r * rate * sin, y: 0, z: r * rate * cos },
      angularVelocity: { x: 0, y: -rate, z: 0 },
      acceleration: { x: -r * rate ** 2 * cos, y: 0, z: -r * rate ** 2 * sin },
    };
  }

  function cart(analytic: boolean): AutoMovieCoreMotionFrame.IScope<unknown> {
    // Only the root itself has an analytic rate.
    const circling: AutoMovieCoreMotionFrame.IReader<unknown> = {
      ...reader("cart", (t: number) => circle(t).transform),
      rate: (target) => (t: number) => (analytic && target.type === "root" ? circle(t) : null),
    };
    return {
      actor: "cart",
      reader: (entity) => {
        assert.equal(entity, "cart");
        return circling;
      },
    };
  }

  test("estimates circular root rates within the central-difference error bound", () => {
    const read = framePrepareSample(cart(false), root)(root);
    const tolerance: number = radius * rate ** 3 * STEP ** 2;
    for (const t of [0, 0.4, 1.7]) {
      const sample = read(t);
      const expected = circle(t);
      assert.ok(vclose(sample.velocity, expected.velocity, tolerance));
      assert.ok(vclose(sample.acceleration, expected.acceleration, tolerance * rate));
      assert.ok(vclose(sample.angularVelocity, expected.angularVelocity, tolerance));
    }
  });

  test("includes the offset's tangential velocity in the local axes and supports rewinds", () => {
    const distance: number = 0.5;
    const target: IAutoMovieMotionFrameTarget.IEntity = {
      type: "offset",
      of: root,
      transform: { position: { x: distance, y: 0, z: 0 }, rotation: identity },
    };
    const read = framePrepareSample(cart(false), target)(target);
    const t: number = 0.9;
    const sample = read(t);
    const expected = circle(t, radius + distance);
    assert.ok(vclose(sample.transform.position, expected.transform.position));
    assert.ok(vclose(sample.velocity, expected.velocity, (radius + distance) * rate ** 3 * STEP ** 2));
    const times: number[] = [0.1, 0.2, 0.3, 0.4, 0.5];
    const sequential = times.map((time: number) => read(time));
    for (const i of [3, 0, 4, 4, 1, 2, 0]) {
      const a = read(times[i]!);
      const b = sequential[i]!;
      assert.ok(vclose(a.transform.position, b.transform.position, 1e-12));
      assert.ok(qclose(a.transform.rotation, b.transform.rotation));
      assert.ok(vclose(a.velocity, b.velocity, 1e-12));
      assert.ok(vclose(a.angularVelocity, b.angularVelocity, 1e-12));
      assert.ok(vclose(a.acceleration, b.acceleration, 1e-12));
    }
  });

  test("retains analytic rates for a world-axes offset of the scope's actor", () => {
    const target = {
      type: "offset",
      of: { type: "root" },
      axes: "world",
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    } as const;
    const t: number = 0.9;
    const sample = framePrepareSample(cart(true), target)(target)(t);
    const expected = circle(t);
    assert.deepEqual(sample.velocity, expected.velocity);
    assert.deepEqual(sample.angularVelocity, expected.angularVelocity);
    assert.deepEqual(sample.acceleration, expected.acceleration);
    assert.ok(vclose(sample.transform.position, { ...expected.transform.position, y: 1 }));
    assert.ok(qclose(sample.transform.rotation, expected.transform.rotation));
  });
});
