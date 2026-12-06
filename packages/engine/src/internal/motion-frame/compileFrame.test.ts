import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileFrame } from "./compileFrame";
import type { FrameTarget } from "./FrameTarget";
import type { IEntityBinding } from "./IEntityBinding";
import type { AutoMovieEngineMotionFrame } from "../../motion/AutoMovieEngineMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

/** A reader whose root slides along +X at 2 m/s, so every expectation is a closed form. */
function reader(entity: string): AutoMovieEngineMotionFrame.IReader<unknown> {
  const root = (t: number): IAutoMovieRigidTransform => ({ position: { x: 2 * t, y: 0, z: 0 }, rotation: identity });
  return {
    entity,
    root,
    link: () => root,
    site: () => root,
    segment: () => root,
    rate: () => () => null,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
}

function compile(shape: FrameTarget) {
  const requests: IEntityBinding<unknown>[] = [];
  const plan = compileFrame<unknown>("actor", shape, (request) => requests.push(request));
  for (const request of requests) request.bind(() => reader(request.entity));
  return { plan, requests };
}

describe("compileFrame", () => {
  test("holds a world frame still, sharing it for a transform read and copying it for a sample read", () => {
    const shape: FrameTarget = { type: "world", transform: { position: { x: 1, y: 2, z: 3 }, rotation: identity } };
    const { plan } = compile(shape);
    assert.equal(plan.still, true);
    assert.equal(plan.bind(shape, "transform").at(5), (shape as { transform: IAutoMovieRigidTransform }).transform);
    const sampled = plan.bind(shape, "sample").at(5);
    assert.notEqual(sampled, (shape as { transform: IAutoMovieRigidTransform }).transform);
    assert.deepEqual(sampled, (shape as { transform: IAutoMovieRigidTransform }).transform);
  });

  test("registers a leaf on the acting entity unless it names another", () => {
    const { requests } = compile({
      type: "mirror",
      of: { type: "root" },
      plane: { type: "link", entity: "door", link: "panel" },
    });
    assert.deepEqual(requests.map((request) => request.entity), ["actor", "door"]);
  });

  test("composes an offset on a moving root in the root's axes", () => {
    const shape: FrameTarget = {
      type: "offset",
      of: { type: "root" },
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: quarterY },
    };
    const { plan } = compile(shape);
    assert.equal(plan.still, false);
    const frame = plan.bind(shape, "transform").at(1.5);
    assert.deepEqual(frame.position, { x: 3, y: 1, z: 0 });
    assert.deepEqual(frame.rotation, quarterY);
  });

  test("reflects a moving root in a world mirror at y = 1", () => {
    const shape: FrameTarget = {
      type: "mirror",
      of: { type: "offset", of: { type: "root" }, transform: { position: { x: 0, y: 3, z: 0 }, rotation: identity } },
      plane: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } },
    };
    const frame = compile(shape).plan.bind(shape, "sample").at(2);
    assert.deepEqual(frame.position, { x: 4, y: -1, z: 0 });
  });

  test("turns a frame about the line between two world targets", () => {
    const shape: FrameTarget = {
      type: "turn",
      of: { type: "world", transform: { position: { x: 1, y: 0, z: 0 }, rotation: identity } },
      from: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
      to: { type: "world", transform: { position: { x: 0, y: 5, z: 0 }, rotation: identity } },
      degrees: 90,
    };
    const frame = compile(shape).plan.bind(shape, "transform").at(0);
    // A quarter turn about +Y carries +X to -Z.
    assert.ok(Math.abs(frame.position.x) < 1e-15 && Math.abs(frame.position.z + 1) < 1e-15);
  });

  test("defers the refusal of a turn between coincident still targets to the read", () => {
    const point = { type: "world" as const, transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity } };
    const shape: FrameTarget = { type: "turn", of: point, from: point, to: point, degrees: 45 };
    const binding = compile(shape).plan.bind(shape, "sample");
    assert.throws(() => binding.at(0), RangeError);
  });

  test("offers the centred read a neighbour binder that reads new values", () => {
    const shape: FrameTarget = { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity } };
    const centred = compile(shape).plan.bind(shape, "center");
    const next = centred.neighbor!({ type: "world", transform: { position: { x: 7, y: 0, z: 0 }, rotation: identity } });
    assert.equal(next.at(0).position.x, 7);
  });
});
