import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { validateAffordance } from "./validateAffordance";

const frame = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const paths = (affordance: object): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateAffordance({ id: "a", frame, extent: null, ...affordance } as IAutoMovieAffordance, "$a", out);
  return out.items.map((item) => item.path);
};

const square = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 1, y: 0, z: 1 },
];

describe("validateAffordance", (): void => {
  test("admits a point-like affordance and a stack top with a face", (): void => {
    assert.deepEqual(paths({ kind: "seat", depth: 0.4 }), []);
    assert.deepEqual(paths({ kind: "stack-top", extent: square }), []);
  });

  test("refuses a non-unit frame rotation and a nonpositive scale", (): void => {
    assert.deepEqual(
      paths({ kind: "seat", frame: { ...frame, rotation: { x: 0, y: 0, z: 0, w: 2 }, scale: { x: 1, y: 0, z: 1 } } }),
      ["$a.frame.rotation", "$a.frame.scale.y"],
    );
  });

  test("a stated dimension is positive", (): void => {
    assert.deepEqual(paths({ kind: "seat", depth: 0 }), ["$a.depth"]);
    assert.deepEqual(paths({ radius: 0 }), ["$a.radius"]);
    assert.deepEqual(paths({ radius: 0.1 }), []);
  });

  test("what keeps a load in states its room", (): void => {
    const room = { width: 0.4, depth: 0.3, height: 0.2 };
    assert.deepEqual(paths({ ...room, retention: "open" }), []);
    assert.deepEqual(paths({ ...room, retention: "lid-closed", gate: "hinge" }), []);
    assert.deepEqual(paths({ ...room, retention: "lid-closed" }), ["$a.gate"]);
    assert.deepEqual(paths({ retention: "open" }), ["$a.width", "$a.depth", "$a.height"]);
  });

  test("a joint may stand at one end of its run, but must have a run", (): void => {
    // The slider of `range="-1 0"` at rest at 0 that MuJoCo da8449a12f loads in
    // ForwardTest.DiscreteImpedanceInEffectiveMetric
    // (test/engine/engine_forward_test.cc). Its tests hold no case of the empty
    // range that mjCJoint::Compile refuses.
    assert.deepEqual(paths({ kind: "slider", travel: 0, reverse: 1 }), []);
    for (const kind of ["slider", "hinge", "knob"]) {
      assert.deepEqual(paths({ kind, travel: 0, reverse: 0.2 }), []);
      assert.deepEqual(paths({ kind, travel: 0.2, reverse: 0 }), []);
      assert.deepEqual(paths({ kind, travel: 0, reverse: 0 }), ["$a.travel"]);
      assert.deepEqual(paths({ kind, travel: 0 }), ["$a.travel"]);
      assert.deepEqual(paths({ kind, travel: -0.1, reverse: 0.2 }), ["$a.travel"]);
    }
    assert.deepEqual(paths({ kind: "button", travel: 0 }), ["$a.travel"]);
  });

  test("an extent has three or more non-collinear points, whatever the site is for", (): void => {
    assert.deepEqual(paths({ kind: "seat", extent: square }), []);
    assert.deepEqual(paths({ extent: square.slice(0, 2) }), ["$a.extent"]);
    assert.deepEqual(
      paths({ extent: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }] }),
      ["$a.extent"],
    );
  });
});
