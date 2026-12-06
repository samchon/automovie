import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { exactSignedVolume } from "./exactSignedVolume";

// Unit cube corner i sits at (i & 1, (i >> 1) & 1, (i >> 2) & 1); every face winds outward.
const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const cube = (side: number, offset: number): number[] =>
  Array.from({ length: 24 }, (_: unknown, at: number): number => {
    const corner: number = Math.floor(at / 3);
    return offset + side * ((corner >> at % 3) & 1);
  });

describe("exactSignedVolume", () => {
  test("is the enclosed volume of an outward cube and its negation when every face is reversed", () => {
    assert.equal(exactSignedVolume(cube(1, 0), CUBE_INDICES), 1);
    const reversed: number[] = CUBE_INDICES.map(
      (_: number, at: number): number => CUBE_INDICES[at - (at % 3) + 2 - (at % 3)]!,
    );
    assert.equal(exactSignedVolume(cube(1, 0), reversed), -1);
  });

  test("is translation invariant where the float determinant sum cancels catastrophically", () => {
    // Every coordinate 2^52 + {0, 1} is exact; the volume stays exactly one.
    assert.equal(exactSignedVolume(cube(1, 2 ** 52), CUBE_INDICES), 1);
  });

  test("reaches both ends of the binary64 range without overflow or flush to zero", () => {
    // Side 2^341: each product is 2^1023, so a direct sum of six overflows.
    assert.equal(exactSignedVolume(cube(2 ** 341, 0), CUBE_INDICES), 2 ** 1023);
    // Side 2^-358: the volume 2^-1074 is the least subnormal.
    assert.equal(exactSignedVolume(cube(2 ** -358, 0), CUBE_INDICES), 2 ** -1074);
  });

  test("rounds the exact sixth of a determinant to the nearest double", () => {
    // The origin tetrahedron on the three unit axes has determinant 1.
    assert.equal(exactSignedVolume([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 1, 2]), 1 / 6);
    assert.equal(exactSignedVolume([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 2, 1]), -1 / 6);
    assert.equal(exactSignedVolume([1, 0, 0, 0, 1, 0, 0, 0, 1], []), 0);
  });
});
