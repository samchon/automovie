import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareGarmentPlace } from "./prepareGarmentPlace";
import { sideOfGarmentBound } from "./sideOfGarmentBound";

/** A face of 1 m in the plane of the ground, which looks up along z, under a standoff of 0.25 to 0.5. */
const place = prepareGarmentPlace([0, 0, 0, 1, 0, 0, 0, 1, 0], { minimum: 0.25, maximum: 0.5 });

/** A cloth triangle at a height, that reaches beyond the face on every side or is moved along x. */
const cloth = (height: number, move: number = 0): number[] =>
  [-1 + move, -1, height, 4 + move, -1, height, -1 + move, 4, height];

test.each([
  ["within the standoff", 0.3, 0, "all"],
  ["too near", 0.2, 0, "none"],
  ["behind the face", -0.3, 0, "none"],
  ["too far", 0.6, 0, "none"],
  ["beside the face", 0.3, 9, "none"],
  // The cut has to tell these.
  ["over a part of the face", 0.3, 1.5, "unsure"],
  ["on the nearer limit", 0.25, 0, "unsure"],
  ["on the farther limit", 0.5, 0, "unsure"],
  ["with its edge through two corners", 0.3, 1, "unsure"],
] as const)("cloth %s is placed without a cut only where rounding cannot change the answer", (_, height, move, expected): void => {
  assert.equal(place(cloth(height, move)), expected);
  // Seen from the other side of the cloth.
  const [a, b, c, d, e, f, ...rest] = cloth(height, move);
  assert.equal(place([d!, e!, f!, a!, b!, c!, ...rest]), expected);
});

test("cloth without an area and sizes past the products of binary64 are left to the cut", (): void => {
  assert.equal(place([0, 0, 0.3, 1, 0, 0.3, 2, 0, 0.3]), "unsure");
  assert.equal(place([...cloth(0.3).slice(0, 8), Number.MAX_VALUE]), "unsure");
  const small: number = 1e-120;
  assert.equal(
    prepareGarmentPlace([0, 0, 0, small, 0, 0, 0, small, 0], { minimum: 0.25, maximum: 0.5 })(cloth(0.3)), "unsure",
  );
});

test("a triangle lies on one side of a bound only where every corner does", (): void => {
  // Three times the height over 0.5 m.
  const side = sideOfGarmentBound([0n, 6n, 0n, -3n]);
  assert.equal(side([9, 0.6, 9, -9, 0.7, 0, 0, 0.8, 0]), 1);
  assert.equal(side([9, 0.4, 9, -9, 0.3, 0, 0, 0.2, 0]), -1);
  assert.equal(side([9, 0.4, 9, -9, 0.6, 0, 0, 0.2, 0]), 0);
  assert.equal(side([9, 0.5, 9, -9, 0.6, 0, 0, 0.7, 0]), 0);
  // A form past the range of binary64 tells nothing.
  assert.equal(sideOfGarmentBound([0n, 1n << 2000n, 0n, 0n])([0, 1, 0, 0, 1, 0, 0, 1, 0]), 0);
});
