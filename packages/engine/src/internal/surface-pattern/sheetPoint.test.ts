import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sheetPoint } from "./sheetPoint";

void test("divides the offset from the origin by the tile on an unturned sheet", (): void => {
  assert.deepEqual(sheetPoint({ u: 3, v: 2 }, { u: 1, v: 0 }, 0, { u: 0.5, v: 2 }), { x: 4, y: 1 });
});

void test("turns the offset into the grain before dividing", (): void => {
  // A quarter-turn grain maps the face offset (0, 1) to sheet (1, 0).
  const point = sheetPoint({ u: 0, v: 1 }, { u: 0, v: 0 }, Math.PI / 2, { u: 1, v: 1 });
  assert.ok(Math.abs(point.x - 1) < 1e-12);
  assert.ok(Math.abs(point.y) < 1e-12);
});
