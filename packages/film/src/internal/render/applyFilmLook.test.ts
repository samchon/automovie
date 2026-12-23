import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { applyFilmLook } from "./applyFilmLook";
import { findFilmLookFault } from "./findFilmLookFault";

type IColor = readonly [number, number, number];

function lattice(size: number, map: (color: IColor) => IColor): IAutoMovieFilmLook.ITable {
  const values: number[] = [];
  for (let b: number = 0; b < size; ++b)
    for (let g: number = 0; g < size; ++g)
      for (let r: number = 0; r < size; ++r)
        values.push(...map([r / (size - 1), g / (size - 1), b / (size - 1)]));
  return { size, values };
}

function near(left: IColor, right: IColor, tolerance: number = 1e-12): void {
  left.forEach((value: number, channel: number): void =>
    assert.ok(Math.abs(value - right[channel]!) <= tolerance, `${left} against ${right}`),
  );
}

const COLORS: readonly IColor[] = [
  [0, 0, 0],
  [1, 1, 1],
  [0.31, 0.72, 0.11],
  [0.72, 0.31, 0.93],
  [0.2, 0.2, 0.2],
  [0.4, 0.4, 0.1],
  [0.1, 0.4, 0.4],
];

describe("applyFilmLook", (): void => {
  test("returns every map that is linear in the colour, in each order of the channels", (): void => {
    const mix = ([r, g, b]: IColor): IColor => [0.2 + 0.5 * r - 0.1 * g, 0.3 * g + 0.6 * b, 1.4 * b - 0.3 * r];
    const look: IAutoMovieFilmLook = { input: "picture", lattice: lattice(17, mix) };
    for (const color of COLORS) near(applyFilmLook(look, color), mix(color));
  });

  test("reads a grey colour from grey entries alone", (): void => {
    const look: IAutoMovieFilmLook = {
      input: "picture",
      lattice: lattice(5, ([r, g, b]: IColor): IColor => (r === g && g === b ? [r, r, r] : [9, -9, 4])),
    };
    near(applyFilmLook(look, [0.37, 0.37, 0.37]), [0.37, 0.37, 0.37]);
  });

  test("places light by its stops and holds the ends of the range", (): void => {
    const look: IAutoMovieFilmLook = {
      input: { minimum: -4, maximum: 4 },
      curves: { size: 9, values: Array.from({ length: 27 }, (_: unknown, at: number): number => Math.floor(at / 3)) },
    };
    near(applyFilmLook(look, [1, 2, Math.SQRT2]), [4, 5, 4.5]);
    near(applyFilmLook(look, [0, -1, 1000]), [0, 0, 8]);
  });

  test("reads the curves before the lattice, each over its own range", (): void => {
    const look: IAutoMovieFilmLook = {
      input: "picture",
      curves: { size: 2, minimum: { r: -1, g: 0, b: 0 }, values: [0, 0, 0, 2, 2, 2] },
      lattice: { ...lattice(3, (color: IColor): IColor => color), maximum: { r: 2, g: 2, b: 2 } },
    };
    near(applyFilmLook(look, [0, 0.25, 1]), [0.5, 0.25, 1]);
  });
});

describe("findFilmLookFault", (): void => {
  test("names what keeps a look from being drawn", (): void => {
    const table: IAutoMovieFilmLook.ITable = { size: 2, values: [0, 0, 0, 1, 1, 1] };
    assert.equal(findFilmLookFault({ input: "picture", curves: table }), null);
    assert.match(findFilmLookFault({ input: "picture" })!, /neither/);
    assert.match(findFilmLookFault({ input: { minimum: 2, maximum: 2 }, curves: table })!, /stops/);
    assert.match(findFilmLookFault({ input: "picture", lattice: table })!, /needs 24 values, but it has 6/);
    assert.match(findFilmLookFault({ input: "picture", curves: { ...table, size: 1 } })!, /size is 1/);
    assert.match(
      findFilmLookFault({ input: "picture", curves: { ...table, minimum: { r: 0, g: 1, b: 0 } } })!,
      /channel g/,
    );
  });
});
