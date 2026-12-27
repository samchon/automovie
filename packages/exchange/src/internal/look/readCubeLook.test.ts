import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieIngestCubeLook } from "../../look/AutoMovieIngestCubeLook";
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

  test("tells what the format does not allow and reads the rest", (): void => {
    /** Two entries of a one-dimensional table that leaves every colour as it is. */
    const plain: number[] = [0, 0, 0, 1, 1, 1];
    const cases: readonly (readonly [string, readonly RegExp[], readonly number[]])[] = [
      ["0 0 0\nLUT_1D_SIZE 2\n0 0 0\n1 1 1", [/^line 1: .*before the size/], plain],
      ["LUT_1D_SIZE 2\nLUT_1D_SIZE 3\n0 0 0\n1 1 1", [/^line 2: LUT_1D_SIZE stands there again/], plain],
      ["LUT_1D_SIZE 2\nLUT_3D_SIZE 257\n0 0 0\n1 1 1", [/^line 2: .*2 to 256/], plain],
      ["LUT_1D_SIZE 2\n0 0\n.5 .5 .5", [/^line 2: .*three numbers/], [0, 0, 0, 0.5, 0.5, 0.5]],
      ["LUT_1D_SIZE 2\n.5 .5 .5\nnan 0 0", [/^line 3: .*three numbers/], [0.5, 0.5, 0.5, 1, 1, 1]],
      ["LUT_1D_SIZE 2\n0 0 0\nTITLE late\n1 1 1", [/^line 3: TITLE stands after/], plain],
      ["LUT_1D_SIZE 2\n0 0 0\n1 1 1\n2 2 2\n3 3 3", [/^line 4: .*behind those.* 2 lines/], plain],
      ["LUT_1D_SIZE 2\n.5 .5 .5", [/^LUT_1D: .*needs 2 lines of values, but 1 are there/], [0.5, 0.5, 0.5, 1, 1, 1]],
      ["SHAPER 2\nLUT_1D_SIZE 2\n0 0 0\n1 1 1", [/^line 1: .*"SHAPER"/], plain],
      ["LUT_1D_SIZE 2\nDOMAIN_MIN 1 0 1\n0 0 0\n1 1 1", [/^LUT_1D: .*does not rise in r, b/], plain],
    ];
    for (const [text, findings, values] of cases) {
      const look: AutoMovieIngestCubeLook.ILook = readCubeLook(text, "picture");
      assert.deepEqual(look.curves, { size: 2, values }, text);
      assert.equal(look.lattice, undefined, text);
      assert.equal(look.findings?.length, findings.length, text);
      for (const [place, { path, reason }] of look.findings!.entries())
        assert.match(`${path}: ${reason}`, findings[place]!);
    }
  });

  test("fills missing entries of a lattice with the colour of their place", (): void => {
    const { lattice }: IAutoMovieFilmLook = readCubeLook(
      "LUT_3D_SIZE 2\nDOMAIN_MIN -1 0 0\nDOMAIN_MAX 1 2 4\n9 9 9", "picture",
    );
    assert.deepEqual(lattice!.values, [
      9, 9, 9, 1, 0, 0, -1, 2, 0, 1, 2, 0, -1, 0, 4, 1, 0, 4, -1, 2, 4, 1, 2, 4,
    ]);
  });

  test("gives a shared domain to the table without a range of its own", (): void => {
    const look: AutoMovieIngestCubeLook.ILook = readCubeLook(
      `LUT_1D_SIZE 2\nLUT_1D_INPUT_RANGE 0 3\nLUT_3D_SIZE 2\nDOMAIN_MAX 2 2 2\n0 0 0\n3 3 3\n${CORNERS}`, "picture",
    );
    assert.deepEqual([look.curves!.maximum, look.lattice!.maximum], [{ r: 3, g: 3, b: 3 }, { r: 2, g: 2, b: 2 }]);
    assert.deepEqual(look.findings!.map(({ path }): string => path), ["DOMAIN"]);
  });

  test("keeps the row and plane of a missing value after a decimal overflows", (): void => {
    // Entry 16 is the middle red at the last green in the middle blue plane.
    const text = ["LUT_3D_SIZE 3", ...Array<string>(16).fill("0 0 0"), "1e400 2 3"].join("\n");
    const { lattice, findings } = readCubeLook(text, "picture");
    assert.deepEqual(lattice!.values.slice(48, 51), [0.5, 1, 0.5]);
    assert.deepEqual(lattice!.values.slice(-3), [1, 1, 1]);
    assert.deepEqual(findings, [
      { path: "line 18", reason: "A value is not three numbers. It leaves its colour as it is." },
      { path: "LUT_3D", reason: "The table needs 27 lines of values, but 17 are there. The missing ones leave their colour as it is." },
    ]);
  });

  test("refuses a file without the usable size of a table", (): void => {
    assert.throws((): unknown => readCubeLook("TITLE empty", "picture"), /no usable LUT_1D_SIZE/);
    assert.throws((): unknown => readCubeLook("LUT_1D_SIZE 2.5\n0 0 0", "picture"), /line 1: .*integer/);
  });
});
