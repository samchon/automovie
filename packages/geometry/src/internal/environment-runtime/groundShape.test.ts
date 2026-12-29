import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentPatch } from "./environmentPatch";
import { groundShape } from "./groundShape";
import { prepareGroundShapes } from "./prepareGroundShapes";

it("shares grid extrema across finishes and skips unrequested prepared projections", () => {
  for (const n of [8, 16]) {
    let reads = 0;
    const heights = Array.from({ length: n * n }, (_, i) => Number(i === n + 1));
    const rule: IAutoMovieHeightRule.IGraded = {
      kind: "graded", beds: [], tolerance: 0.01, extent: { x: 0, z: 0, width: 1, depth: 1 },
      relief: { kind: "shaped", order: "shapes-then-noise",
        base: { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: 0 },
        grid: { originX: 0, originZ: 0, minX: 0, maxX: 1, minZ: 0, maxZ: 1, cols: n, rows: n,
          get heights() { ++reads; return heights; } } },
    };
    const patch = environmentPatch("land", "yard", {
      id: "ground", kind: "floor", height: rule,
      polygon: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }],
    }, environmentFrame(), true);
    const patches = Array.from({ length: n }, () => patch);
    const shape = prepareGroundShapes(() => "key");
    reads = 0;
    for (const p of patches) assert.equal(shape(p)[0]!.bounds.max.y, 1);
    assert.equal(reads, 1);
    reads = 0;
    for (const p of patches) groundShape(p, () => "key");
    assert.equal(reads, n);
    let visits = 0;
    const source = new Proxy(patches, { get(target, prop, receiver) {
      if (prop === Symbol.iterator) ++visits;
      return Reflect.get(target, prop, receiver);
    } });
    const empty = environmentGround(source, new Set());
    assert.throws(() => empty({ spaceId: "yard", x: 0, z: 0 }));
    assert.equal(visits, 0);
    environmentGround(source, new Set(["yard"]));
    assert.equal(visits, 1);
  }
});

it("keeps tilted deck support and collision together", () => {
  for (const angle of [0, 30, 90, 0]) {
    const frame = { position: { x: 0, y: 0, z: 0 }, rotation: prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle) };
    const patch = environmentPatch("deck", "ship", {
      id: "floor", kind: "floor", height: { kind: "constant", value: 0 },
      polygon: [{ x: 1, y: 0, z: -1 }, { x: 3, y: 0, z: -1 },
        { x: 3, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }],
    }, frame, true, false, undefined, frame);
    const shapes = prepareGroundShapes(digestTestContent)(patch);
    const mid = preparePoint(frame)({ x: 2, y: 0, z: 0 });
    const point = { spaceId: "ship", x: mid.x, z: mid.z, below: mid.y };
    const local = environmentGround([patch], new Set(["ship"]), new Map([["ship", frame]]), true);
    assert.equal(local(point)?.height, 0);
    if (angle === 90) {
      assert.deepEqual(shapes, []);
      assert.equal(environmentGround([patch], new Set(["ship"]))(point), null);
    } else {
      const shape = shapes[0]!;
      assert.ok(shape.geometry.kind === "ground");
      const height = prepareGroundRule(shape.geometry.rule).height(mid.x, mid.z);
      assert.ok(Math.abs(height - mid.y) < 1e-12);
      const read = environmentGround([patch], new Set(["ship"]));
      assert.equal(read(point)?.height, height);
    }
  }
});

it("rounds graded support bounds outward for planes and both shaped relief orders", () => {
  const base = { kind: "plane", originHeight: 1, slopeX: Number.EPSILON / 4, slopeZ: 0 } as const;
  for (const relief of [
    base,
    { kind: "shaped", base, order: "noise-then-shapes" },
    { kind: "shaped", base, order: "shapes-then-noise" },
  ] as const) {
    const patch = environmentPatch("yard", "yard", {
      id: "land", kind: "floor",
      polygon: [
        { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 },
      ],
      height: {
        kind: "graded", extent: { x: 0, z: 0, width: 1, depth: 1 },
        tolerance: 0.01, relief, beds: [],
      },
    }, environmentFrame(), true);
    assert.ok(patch.support.boundary.every((p) => p.y === 1));
    const { min, max } = groundShape(patch, digestTestContent).bounds;
    assert.equal(min.y, 1);
    assert.equal(max.y, 1 + Number.EPSILON);
  }
});

it("encloses graded bed extrema after product and translation cancellation", () => {
  function bounds(height: IAutoMovieHeightRule.IPlane, left: number = 0) {
    const extent = { x: left - 3, z: -2, width: 7, depth: 7 };
    const grade = 2 * (Number.MAX_SAFE_INTEGER + 1);
    const patch = environmentPatch("yard", "yard", {
      id: "land", kind: "floor",
      polygon: [
        { x: left - 3, y: 0, z: -2 }, { x: left + 4, y: 0, z: -2 },
        { x: left + 4, y: 0, z: 5 }, { x: left - 3, y: 0, z: 5 },
      ],
      height: {
        kind: "graded", extent, tolerance: 0.01,
        relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
        beds: [{
          polygon: [
            { x: left, z: 1 }, { x: left + 1, z: 1 },
            { x: left + 1, z: 2 }, { x: left, z: 2 },
          ],
          margin: 0, cut: grade, fill: grade, height,
        }],
      },
    }, environmentFrame(), true);
    assert.ok(patch.support.boundary.every((point) => point.y === 0));
    return groundShape(patch, digestTestContent).bounds;
  }
  const m = Number.MAX_SAFE_INTEGER + 1;
  for (const offset of [0, 268435456]) {
    const plane = { kind: "plane" as const, originHeight: 1, slopeX: m, slopeZ: -m + offset };
    assert.equal(bounds(plane).max.y, offset + 1);
    assert.equal(bounds({ ...plane, originHeight: -1, slopeX: -m, slopeZ: m - offset }).min.y, -offset - 1);
  }
  const n = 134217728;
  assert.equal(bounds({ kind: "plane", originHeight: -2 * m, slopeX: n + 1, slopeZ: 0 }, n - 1).min.y, -1);
  assert.equal(bounds({
    kind: "plane", originHeight: 1, slopeX: Number.EPSILON / 4, slopeZ: 0,
  }).max.y, 1 + Number.EPSILON);
});
