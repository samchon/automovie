import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readCubeLook } from "./readCubeLook";

const CORNERS: string = ["0 0 0", "1 0 0", "0 1 0", "1 1 0", "0 0 1", "1 0 1", "0 1 1", "1 1 1"].join("\n");

describe("readCubeLook", (): void => {
  test("reads a three-dimensional table with its range, comments and either line end", (): void => {
    const look: IAutoMovieFilmLook = readCubeLook(
      `# made by hand\r\nTITLE "corner look"\r\nDOMAIN_MIN -1 0 0\r\nDOMAIN_MAX 1 2 1.5e0\r\nLUT_3D_SIZE 2\r\n\r\n${CORNERS}`,
      "picture",
    );
    assert.deepEqual(look, {
      input: "picture",
      lattice: {
        size: 2,
        minimum: { r: -1, g: 0, b: 0 },
        maximum: { r: 1, g: 2, b: 1.5 },
        values: CORNERS.split(/\s+/).map(Number),
      },
    });
  });

  test("reads the one-dimensional table before the other, each with its own range", (): void => {
    const look: IAutoMovieFilmLook = readCubeLook(
      `LUT_1D_SIZE 3\nLUT_1D_INPUT_RANGE -2 2\nLUT_3D_SIZE 2\nLUT_3D_INPUT_RANGE 0 1\n0 0 0\n.5 .5 .5\n1 1 1\n${CORNERS}\n`,
      { minimum: -8, maximum: 4 },
    );
    assert.deepEqual(look.input, { minimum: -8, maximum: 4 });
    assert.deepEqual(look.curves, {
      size: 3,
      minimum: { r: -2, g: -2, b: -2 },
      maximum: { r: 2, g: 2, b: 2 },
      values: [0, 0, 0, 0.5, 0.5, 0.5, 1, 1, 1],
    });
    assert.equal(look.lattice?.values.length, 24);
  });

  test("names the line or the count the format does not allow", (): void => {
    const cases: readonly (readonly [string, RegExp])[] = [
      ["0 0 0", /Line 1 .*before the size/],
      ["LUT_3D_SIZE 257", /Line 1 .*2 to 256/],
      ["LUT_1D_SIZE 2.5", /Line 1 .*integer/],
      ["LUT_1D_SIZE 2\nLUT_1D_SIZE 2", /Line 2 .*repeats/],
      ["LUT_1D_SIZE 2\n0 0 0\n0 0", /Line 3 .*3 numbers/],
      ["LUT_1D_SIZE 2\n0 0 0\n0 0 nan", /Line 3 .*3 numbers/],
      ["LUT_1D_SIZE 2\n0 0 0\nTITLE late", /Line 3 .*after the values/],
      ["LUT_1D_SIZE 2\n0 0 0\n1 1 1\n1 1 1", /Line 4 .*more/],
      ["LUT_1D_SIZE 2\n0 0 0", /needs 2 lines of values, but it has 1/],
      ["SHAPER 2", /Line 1 .*SHAPER/],
      ["TITLE empty", /no LUT_1D_SIZE/],
      ["LUT_1D_SIZE 2\nDOMAIN_MIN 1 1 1\n0 0 0\n1 1 1", /does not rise/],
    ];
    for (const [text, message] of cases)
      assert.throws((): void => void readCubeLook(text, "picture"), message);
  });
});
