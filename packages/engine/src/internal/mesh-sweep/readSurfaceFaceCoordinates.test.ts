import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSurfaceCage } from "@automovie/interface";

import { readSurfaceFaceCoordinates } from "./readSurfaceFaceCoordinates";

type Corner = IAutoMovieSurfaceCage["corners"][number][number];
const at = (patch: number, s: number, t: number): Corner => ({ patch, s, t }) as Corner;
const QUAD = [at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1)] as IAutoMovieSurfaceCage["corners"][number];

/** A cage of one quad face and one triangle face over one patch. */
function cage(corners: IAutoMovieSurfaceCage["corners"]): IAutoMovieSurfaceCage {
  return {
    cage: { positions: [], faces: [[0, 1, 2, 3], [0, 1, 2]], uvs: [], uvFaces: [] },
    corners,
    patches: [{ name: "skin", columns: 1, rows: 1, grid: true, faces: [0, 1] }],
  } as unknown as IAutoMovieSurfaceCage;
}

describe("readSurfaceFaceCoordinates", () => {
  test("returns a quad face's four chart corners on one patch", () => {
    assert.equal(readSurfaceFaceCoordinates(cage([QUAD]), 0, "seam"), QUAD);
  });

  test("refuses a face out of range or not a quad", () => {
    assert.throws(() => readSurfaceFaceCoordinates(cage([QUAD]), 3, "seam"), /seam lies on face 3, which is out of range/);
    assert.throws(() => readSurfaceFaceCoordinates(cage([QUAD, QUAD]), 1, "seam"), /face 1, which is not a quad/);
  });

  test("refuses a missing patch, mixed patches or chart coordinates outside [0, 1]", () => {
    const corners = (...c: Corner[]) => [c as IAutoMovieSurfaceCage["corners"][number]];
    assert.throws(() => readSurfaceFaceCoordinates(cage(corners(at(2, 0, 0), at(2, 1, 0), at(2, 1, 1), at(2, 0, 1))), 0, "pin"), /invalid surface patch/);
    assert.throws(() => readSurfaceFaceCoordinates(cage(corners(at(0, 0, 0), at(1, 1, 0), at(0, 1, 1), at(0, 0, 1))), 0, "pin"), /invalid chart coordinates/);
    assert.throws(() => readSurfaceFaceCoordinates(cage(corners(at(0, 0, 0), at(0, 1.5, 0), at(0, 1, 1), at(0, 0, 1))), 0, "pin"), /invalid chart coordinates/);
    assert.doesNotThrow(() => readSurfaceFaceCoordinates(cage(corners(at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1))), 0, "pin"));
  });
});
