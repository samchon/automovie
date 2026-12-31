import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieBernsteinPolynomial64, AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { prepareBicubicAtlasBoundary64 } from "./prepareBicubicAtlasBoundary64";

const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number): number => i);
const plane: AutoMovieVector3Tuple[] = ids.map((id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)]);
const authority: IAutoMovieBicubicAtlasTessellation64.IBoundaryAuthority = { id: "edge", controlIds: [0, 1, 2, 3] };
const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
  topologyDomain: "boundary",
  controlsMm: plane,
  patches: [{ id: "first", controlIds: ids }],
  toleranceMm: 0.01,
  maxCells: 2,
  maxVerticesPerChunk: 4,
  boundaryAuthorities: [authority],
  boundaryBindings: [{ patch: "first", side: 0, authority: "edge", start: 0, end: 1, normalFan: "face" }],
};

describe("prepareBicubicAtlasBoundary64", () => {
  test("binds a patch side to its canonical cubic once", () => {
    const out = prepareBicubicAtlasBoundary64(input, ATLAS_SIDES);
    assert.deepEqual(out.curves.get("edge"), [0, 1, 2, 3].map((id: number): AutoMovieVector3Tuple => plane[id]!));
    assert.equal(out.bindings.get("first:0"), input.boundaryBindings![0]);
    assert.equal(out.conflicts.size, 0);
  });

  test("binds a side without a stated curve to the whole cubic of its own controls", () => {
    // The second patch starts on the row where the first one ends.
    const second: number[] = ids.map((id: number): number => id + 12);
    const controlsMm: AutoMovieVector3Tuple[] = Array.from({ length: 28 }, (_: unknown, id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)]);
    const out = prepareBicubicAtlasBoundary64(
      { ...input, controlsMm, patches: [{ id: "first", controlIds: ids }, { id: "second", controlIds: second }], boundaryAuthorities: undefined, boundaryBindings: undefined },
      ATLAS_SIDES,
    );
    assert.equal(out.bindings.size, 8);
    assert.equal(out.curves.size, 7);
    const top = out.bindings.get("first:2")!;
    assert.deepEqual([top.start, top.end, top.normalFan], [0, 1, ""]);
    assert.equal(out.bindings.get("second:0")!.authority, top.authority);
    assert.deepEqual(out.curves.get(top.authority), [12, 13, 14, 15].map((id: number): AutoMovieVector3Tuple => controlsMm[id]!));
  });

  test("keeps a side's own curve apart from a stated curve of the same name", () => {
    const out = prepareBicubicAtlasBoundary64(
      { ...input, boundaryAuthorities: [{ id: "0,1,2,3", controlIds: [12, 13, 14, 15] }], boundaryBindings: undefined },
      ATLAS_SIDES,
    );
    const { authority: own } = out.bindings.get("first:0")!;
    assert.notEqual(own, "0,1,2,3");
    assert.deepEqual(out.curves.get(own), [0, 1, 2, 3].map((id: number): AutoMovieVector3Tuple => plane[id]!));
  });

  test("gives the interval stated for one side to every side with the same controls", () => {
    const half: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding = { patch: "first", side: 0, authority: "edge", start: 0.5, end: 0, normalFan: "face" };
    const patches = [{ id: "first", controlIds: ids }, { id: "second", controlIds: ids }];
    const out = prepareBicubicAtlasBoundary64({ ...input, patches, boundaryBindings: [half] }, ATLAS_SIDES);
    const { authority, start, end, normalFan } = out.bindings.get("second:0")!;
    assert.deepEqual([authority, start, end, normalFan], ["edge", 0.5, 0, ""]);
  });

  test("hands out the restricted controls of each stated side in its own direction", () => {
    const nets: Map<string, AutoMovieBernsteinPolynomial64> = new Map();
    const half: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding = { patch: "first", side: 0, authority: "edge", start: 0.5, end: 0, normalFan: "face" };
    prepareBicubicAtlasBoundary64({ ...input, boundaryBindings: [half] }, ATLAS_SIDES, nets);
    // The curve runs from x = 0 to 3 at a constant rate, so its first half ends at 1.5.
    assert.deepEqual([...nets], [["first:0", [[1.5, 0, 0], [1, 0, 0], [0.5, 0, 0], [0, 0, 0]]]]);
  });

  test("refuses a canonical cubic without one name and four valid controls", () => {
    const bads: IAutoMovieBicubicAtlasTessellation64.IBoundaryAuthority[] = [
      { ...authority, id: " " },
      // Malformed on purpose: the runtime check refuses three controls the type excludes.
      { ...authority, controlIds: [0, 1, 2] } as unknown as IAutoMovieBicubicAtlasTessellation64.IBoundaryAuthority,
      { ...authority, controlIds: [16, 1, 2, 3] },
      { ...authority, controlIds: [-1, 1, 2, 3] },
    ];
    for (const bad of bads)
      assert.throws(
        () => prepareBicubicAtlasBoundary64({ ...input, boundaryAuthorities: [bad] }, ATLAS_SIDES),
        /A canonical cubic requires one name and four valid controls/,
      );
    assert.throws(
      () => prepareBicubicAtlasBoundary64({ ...input, boundaryAuthorities: [authority, authority] }, ATLAS_SIDES),
      /A canonical cubic requires one name and four valid controls/,
    );
  });

  test("refuses a side binding without a valid oriented authority", () => {
    const binding = input.boundaryBindings![0]!;
    for (const bad of [
      { ...binding, authority: "missing" },
      { ...binding, patch: "missing" },
      { ...binding, normalFan: " " },
      { ...binding, side: 4 as 0 },
    ])
      assert.throws(
        () => prepareBicubicAtlasBoundary64({ ...input, boundaryBindings: [bad] }, ATLAS_SIDES),
        /A patch side requires one valid oriented canonical binding/,
      );
    assert.throws(
      () => prepareBicubicAtlasBoundary64({ ...input, boundaryBindings: [binding, binding] }, ATLAS_SIDES),
      /A patch side requires one valid oriented canonical binding/,
    );
  });

  test("reads each boundary authority control ID once instead of cloning and mapping twice (NM9)", () => {
    let idReads: number = 0;
    const trackedIds = new Proxy([0, 1, 2, 3] as [number, number, number, number], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) idReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const out = prepareBicubicAtlasBoundary64(
      { ...input, boundaryAuthorities: [{ id: "edge", controlIds: trackedIds }] },
      ATLAS_SIDES,
    );
    assert.equal(out.conflicts.size, 0);
    assert.ok(
      idReads <= 4,
      `expected <= 4 authority controlId reads, got ${idReads}`,
    );
  });
});
