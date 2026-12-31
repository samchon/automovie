import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurveBoundaryEdge64, IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { prepareCurveParentContext } from "./prepareCurveParentContext";

const identity = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;
// A quarter turn about +z: x goes to y.
const quarter = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
] as const;

function prepare(
  frames: IAutoMovieCurveHierarchyFrame64[],
  edges: IAutoMovieCurveBoundaryEdge64[] = [],
) {
  const out = {
    frames: new Map<string, IAutoMovieCurveHierarchyFrame64>(),
    edges: new Map<string, IAutoMovieCurveBoundaryEdge64>(),
  };
  prepareCurveParentContext(frames, edges, out.frames, out.edges);
  return out;
}

describe("prepareCurveParentContext", () => {
  test("composes each child onto its parent's world frame", () => {
    // Root: quarter turn at (1, 0, 0). Child: identity at local (2, 0, 0),
    // which the root turns to (0, 2, 0); so its world origin is (1, 2, 0).
    const { frames } = prepare([
      { bone: "root", parent: null, rotation: quarter, translationMm: [1, 0, 0] },
      { bone: "child", parent: "root", rotation: identity, translationMm: [2, 0, 0] },
    ]);
    assert.deepEqual(frames.get("child")!.translationMm, [1, 2, 0]);
    assert.deepEqual(frames.get("child")!.rotation, quarter);
    assert.deepEqual(frames.get("root"), { bone: "root", parent: null, rotation: quarter, translationMm: [1, 0, 0] });
  });

  test("indexes frozen copies of the edges", () => {
    const edge: IAutoMovieCurveBoundaryEdge64 = {
      id: "neck",
      ownerRegion: "trunk",
      ownerBone: "root",
      consumerRegion: "head",
      consumerBone: "root",
    };
    const { edges } = prepare([{ bone: "root", parent: null, rotation: identity, translationMm: [0, 0, 0] }], [edge]);
    assert.deepEqual(edges.get("neck"), edge);
    assert.notEqual(edges.get("neck"), edge);
    assert.equal(Object.isFrozen(edges.get("neck")), true);
  });

  test("refuses a missing parent, a repeated bone or a blank bone", () => {
    const root = { bone: "root", parent: null, rotation: identity, translationMm: [0, 0, 0] } as const;
    assert.throws(() => prepare([{ ...root, bone: "c", parent: "p" }]), /Parents must precede unique bones/);
    assert.throws(() => prepare([root, root]), /Parents must precede unique bones/);
    assert.throws(() => prepare([{ ...root, bone: "" }]), /Parents must precede unique bones/);
  });

  test("refuses a non-orthonormal or reflected frame", () => {
    const base = { bone: "root", parent: null, translationMm: [0, 0, 0] } as const;
    assert.throws(
      () => prepare([{ ...base, rotation: [[2, 0, 0], [0, 1, 0], [0, 0, 1]] }]),
      /Proper orthonormal frame required/,
    );
    assert.throws(
      () => prepare([{ ...base, rotation: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]] }]),
      /Reflected frames are not proper rotations/,
    );
  });

  test("refuses a repeated edge or one naming an unknown bone", () => {
    const frames = [{ bone: "root", parent: null, rotation: identity, translationMm: [0, 0, 0] }] as IAutoMovieCurveHierarchyFrame64[];
    const edge = { id: "e", ownerRegion: "a", ownerBone: "root", consumerRegion: "b", consumerBone: "root" };
    assert.throws(() => prepare(frames, [edge, edge]), /Unique edges need actual owner and consumer bones/);
    assert.throws(
      () => prepare(frames, [{ ...edge, consumerBone: "ghost" }]),
      /Unique edges need actual owner and consumer bones/,
    );
  });

  test("composes a frame whose partial sums overflow and refuses one that overflows itself", () => {
    const big = Number.MAX_VALUE;
    const parent = {
      bone: "root",
      parent: null,
      rotation: [[0.6, 0.8, 0], [-0.8, 0.6, 0], [0, 0, 1]],
      translationMm: [-big / 2, 0, 0],
    } as const;
    // 0.6 + 0.8 - 0.5 = 0.9 of the limit, but the first two terms alone exceed it.
    const [x, y, z] = prepare([
      parent,
      { bone: "child", parent: "root", rotation: identity, translationMm: [big, big, 0] },
    ]).frames.get("child")!.translationMm;
    assert.ok(Math.abs(x / big - 0.9) <= 1e-15);
    assert.ok(Math.abs(y / big + 0.2) <= 1e-15);
    assert.equal(z, 0);
    // The rotated translation alone leaves binary64 first, then the sum of two representable ones does.
    for (const [root, translationMm] of [
      [{ ...parent, translationMm: [0, 0, 0] }, [big, big, 0]],
      [{ ...parent, rotation: identity, translationMm: [big, 0, 0] }, [big, 0, 0]],
    ] as const)
      assert.throws(
        () => prepare([root, { bone: "child", parent: "root", rotation: identity, translationMm }]),
        /Resolved curve frame must remain finite/,
      );
  });
});
