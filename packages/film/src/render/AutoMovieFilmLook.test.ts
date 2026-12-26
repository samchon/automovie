import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmLook } from "../index";

type Rgb = readonly [number, number, number];

function buildLattice(size: number, map: (rgb: Rgb) => Rgb): IAutoMovieFilmLook.ITable {
  const values: number[] = [];
  for (let b: number = 0; b < size; ++b)
    for (let g: number = 0; g < size; ++g)
      for (let r: number = 0; r < size; ++r)
        values.push(...map([r / (size - 1), g / (size - 1), b / (size - 1)]));
  return { size, values };
}

function assertNear(actual: Rgb, expected: Rgb, tol: number = 1e-12): void {
  for (const ch of [0, 1, 2] as const)
    assert.ok(Math.abs(actual[ch] - expected[ch]) <= tol, `${actual} !== ${expected}`);
}

describe("AutoMovieFilmLook", (): void => {
  test("stop tables distinguish dark positive exposures down to the lowest binary64 binade", (): void => {
    const curves = { size: 2, values: [0, 0, 0, 1, 1, 1] };
    // Squaring the 64-bit place value gives the exact unit at -128 stops.
    const place = 1 / 0x1_0000_0000 / 0x1_0000_0000;
    for (const [minimum, unit] of [[-16, 1 / 65536], [-128, place * place], [-1074, Number.MIN_VALUE]] as const) {
      const look = { input: { minimum, maximum: minimum + 4 }, curves };
      assert.equal(AutoMovieFilmLook.findFault(look), null);
      assertNear(AutoMovieFilmLook.apply(look, [0, unit, 16 * unit]), [0, 0, 1]);
      assertNear(AutoMovieFilmLook.apply(look, [2 * unit, 4 * unit, 8 * unit]), [0.25, 0.5, 0.75]);
    }
  });

  test("apply evaluates curve-only, lattice-only, stops-indexed and combined looks of unrelated sizes", (): void => {
    const curveOnly: IAutoMovieFilmLook = {
      input: "picture",
      curves: { size: 3, values: [0, 0, 0, 0.25, 0.5, 0.75, 1, 1, 1] },
    };
    assertNear(AutoMovieFilmLook.apply(curveOnly, [0.5, 0.5, 0.5]), [0.25, 0.5, 0.75]);

    const linearMix = ([r, g, b]: Rgb): Rgb => [0.1 + 0.6 * r, 0.2 + 0.5 * g + 0.1 * b, 0.8 * b];
    const latticeOnly: IAutoMovieFilmLook = {
      input: "picture",
      lattice: buildLattice(5, linearMix),
    };
    assertNear(AutoMovieFilmLook.apply(latticeOnly, [0.3, 0.7, 0.4]), linearMix([0.3, 0.7, 0.4]));

    const stopsLook: IAutoMovieFilmLook = {
      input: { minimum: -2, maximum: 2 },
      curves: { size: 5, values: Array.from({ length: 15 }, (_, i) => Math.floor(i / 3) / 4) },
    };
    // 1.0 linear light = 0 stops = midpoint (0.5).
    assertNear(AutoMovieFilmLook.apply(stopsLook, [1, 2, 0.5]), [0.5, 0.75, 0.25]);

    const combined: IAutoMovieFilmLook = {
      input: "picture",
      curves: { size: 2, values: [0, 0, 0, 0.5, 1, 1] },
      lattice: buildLattice(2, ([r, g, b]: Rgb): Rgb => [r, g * 0.5, b]),
    };
    assertNear(AutoMovieFilmLook.apply(combined, [0.8, 0.6, 0.2]), [0.4, 0.3, 0.2]);
  });

  test("findFault returns null for valid looks and names every fault", (): void => {
    const validTable: IAutoMovieFilmLook.ITable = { size: 2, values: [0, 0, 0, 1, 1, 1] };
    assert.equal(AutoMovieFilmLook.findFault({ input: "picture", curves: validTable }), null);
    assert.match(AutoMovieFilmLook.findFault({ input: "picture" })!, /neither/u);
    assert.match(
      AutoMovieFilmLook.findFault({ input: { minimum: 3, maximum: 1 }, curves: validTable })!,
      /stops/u,
    );
    assert.match(
      AutoMovieFilmLook.findFault({ input: "picture", curves: { ...validTable, size: 1 } })!,
      /2 to 65536/u,
    );
    assert.match(
      AutoMovieFilmLook.findFault({ input: "picture", lattice: { ...validTable, size: 257 } })!,
      /2 to 256/u,
    );
    assert.match(
      AutoMovieFilmLook.findFault({ input: "picture", lattice: validTable })!,
      /needs 24 values/u,
    );
    assert.match(
      AutoMovieFilmLook.findFault({
        input: "picture",
        curves: { ...validTable, minimum: { r: 0, g: 0, b: 1 }, maximum: { r: 1, g: 1, b: 1 } },
      })!,
      /channel b/u,
    );
  });
});
