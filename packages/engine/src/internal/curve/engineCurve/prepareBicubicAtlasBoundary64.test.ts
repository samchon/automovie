import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
    assert.deepEqual([...out.authorities.entries()], [["edge", [0, 1, 2, 3]]]);
    assert.deepEqual([...out.bindings.keys()], ["first:0"]);
    assert.equal(out.conflicts.size, 0);
  });

  test("prepares nothing without declared authorities", () => {
    const out = prepareBicubicAtlasBoundary64({ ...input, boundaryAuthorities: undefined, boundaryBindings: undefined }, ATLAS_SIDES);
    assert.equal(out.authorities.size, 0);
    assert.equal(out.bindings.size, 0);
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
});
