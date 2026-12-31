import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestCubeLook } from "./AutoMovieIngestCubeLook";

const UNIT_CUBE: string = [
  "0 0 0",
  "1 0 0",
  "0 1 0",
  "1 1 0",
  "0 0 1",
  "1 0 1",
  "0 1 1",
  "1 1 1",
].join("\n");

describe("AutoMovieIngestCubeLook", (): void => {
  test("decodes independent 1D, 3D and combined tables with declared input domains", (): void => {
    const curveOnly: AutoMovieIngestCubeLook.ILook =
      AutoMovieIngestCubeLook.decode(
        'TITLE "warm-1d"\nLUT_1D_SIZE 3\nLUT_1D_INPUT_RANGE 0 2\n0 0 0\n0.6 0.5 0.4\n1 1 1\n',
      );
    assert.equal(curveOnly.input, "picture");
    assert.equal(curveOnly.lattice, undefined);
    assert.equal(curveOnly.findings, undefined);
    assert.deepEqual(curveOnly.curves, {
      size: 3,
      minimum: { r: 0, g: 0, b: 0 },
      maximum: { r: 2, g: 2, b: 2 },
      values: [0, 0, 0, 0.6, 0.5, 0.4, 1, 1, 1],
    });

    const combined: AutoMovieIngestCubeLook.ILook =
      AutoMovieIngestCubeLook.decode(
        `# scene-referred shaper + cube\r\nLUT_1D_SIZE 2\r\nLUT_1D_INPUT_RANGE -6 4\r\nLUT_3D_SIZE 2\r\nLUT_3D_INPUT_RANGE 0 1\r\n0 0 0\r\n1 1 1\r\n${UNIT_CUBE}\r\n`,
        { minimum: -6, maximum: 4 },
      );
    assert.deepEqual(combined.input, { minimum: -6, maximum: 4 });
    assert.equal(combined.curves?.size, 2);
    assert.equal(combined.lattice?.size, 2);
    assert.equal(combined.lattice?.values.length, 24);
    assert.equal(combined.findings, undefined);
  });

  test("refuses files without a usable LUT size", (): void => {
    assert.throws(
      (): unknown => AutoMovieIngestCubeLook.decode('TITLE "empty"\n# no size'),
      /no usable LUT_1D_SIZE/u,
    );
    assert.throws(
      (): unknown => AutoMovieIngestCubeLook.decode("LUT_3D_SIZE 2.5\n0 0 0"),
      /line 1: .*integer/u,
    );
    assert.throws(
      (): unknown => AutoMovieIngestCubeLook.decode("LUT_3D_SIZE 1\n0 0 0"),
      /no usable LUT_1D_SIZE/u,
    );
  });

  test("preserves valid table entries alongside ordered findings for damaged lines and short tables", (): void => {
    const damaged: AutoMovieIngestCubeLook.ILook =
      AutoMovieIngestCubeLook.decode(
        [
          "UNKNOWN_KEY 1",
          "LUT_3D_SIZE 2",
          "0.1 0.2 0.3",
          "nan 0 0",
          "0.4 0.5 0.6",
        ].join("\n"),
      );
    assert.equal(damaged.lattice?.size, 2);
    // Entry 0 kept, damaged entry 1 keeps its identity corner [1, 0, 0], entry 2 gets [0.4, 0.5, 0.6],
    // and missing entries 3..7 keep their identity corners.
    assert.deepEqual(damaged.lattice?.values.slice(0, 12), [
      0.1, 0.2, 0.3, 1, 0, 0, 0.4, 0.5, 0.6, 1, 1, 0,
    ]);
    assert.deepEqual(
      (damaged.findings ?? []).map(({ path }): string => path),
      ["line 1", "line 4", "LUT_3D"],
    );
  });
});
