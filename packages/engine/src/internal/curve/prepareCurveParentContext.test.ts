import type { IAutoMovieCurveBoundaryEdge64, IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    matrices: new Map<string, number[]>(),
    edges: new Map<string, IAutoMovieCurveBoundaryEdge64>(),
  };
  const revision = prepareCurveParentContext(frames, edges, out.frames, out.matrices, out.edges);
  return { ...out, revision };
}

describe("prepareCurveParentContext", () => {
  test("composes each child onto its parent's world frame", () => {
    // Root: quarter turn at (1, 0, 0). Child: identity at local (2, 0, 0),
    // which the root turns to (0, 2, 0); so its world origin is (1, 2, 0).
    const { frames, matrices } = prepare([
      { bone: "root", parent: null, rotation: quarter, translationMm: [1, 0, 0] },
      { bone: "child", parent: "root", rotation: identity, translationMm: [2, 0, 0] },
    ]);
    assert.deepEqual(frames.get("child")!.translationMm, [1, 2, 0]);
    assert.deepEqual(frames.get("child")!.rotation, quarter);
    assert.deepEqual(matrices.get("root"), [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1]);
  });

  test("indexes frozen copies of the edges and returns a revision of the whole context", () => {
    const edge: IAutoMovieCurveBoundaryEdge64 = {
      id: "neck",
      ownerRegion: "trunk",
      ownerBone: "root",
      consumerRegion: "head",
      consumerBone: "root",
    };
    const a = prepare([{ bone: "root", parent: null, rotation: identity, translationMm: [0, 0, 0] }], [edge]);
    assert.deepEqual(a.edges.get("neck"), edge);
    assert.notEqual(a.edges.get("neck"), edge);
    assert.equal(Object.isFrozen(a.edges.get("neck")), true);
    const b = prepare([{ bone: "root", parent: null, rotation: identity, translationMm: [0, 0, 1] }], [edge]);
    assert.notEqual(a.revision, b.revision);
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

  test("refuses a composed frame that overflows", () => {
    const big = Number.MAX_VALUE;
    assert.throws(
      () =>
        prepare([
          { bone: "root", parent: null, rotation: identity, translationMm: [big, 0, 0] },
          { bone: "child", parent: "root", rotation: identity, translationMm: [big, 0, 0] },
        ]),
      /Resolved curve frame must remain finite/,
    );
  });
});
