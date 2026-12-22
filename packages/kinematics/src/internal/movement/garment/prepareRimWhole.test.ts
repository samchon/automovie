import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRimWhole } from "./prepareRimWhole";

/** Places on a line, one particle each. */
const at = (...xs: number[]): number[] => xs.flatMap((x) => [x, 0, 0]);

test("a rim is whole until the first cut through it parts, and a cut elsewhere never opens it", () => {
  const pure = { particles: [0, 1, 2], names: ["cuff", "cuff", "cuff"] };
  assert.ok(prepareRimWhole([pure, { particles: [3, 4], names: ["cut/a", "cut/a"] }], "cuff")(at(0, 1, 2, 5, 6)));

  // The cut comes in between the particles 2 and 3, and 4 is where it ends in the cloth.
  const slit = { particles: [3, 0, 1, 2, 4], names: ["cuff", "cuff", "cuff", "cut/a", "cut/a"] };
  const opened = prepareRimWhole([slit], "cuff");
  assert.ok(opened(at(0, 1, 2, 2, 7)));
  assert.ok(!opened(at(0, 1, 2, 2.001, 7)));

  // A piece falls out of the cuff between two cuts, the first of which is made before the second.
  const rest = { particles: [0, 1, 6], names: ["cuff", "cut/b", "cut/a"] };
  const piece = { particles: [2, 3, 7], names: ["cuff", "cut/a", "cut/b"] };
  const fallen = prepareRimWhole([rest, piece], "cuff");
  assert.ok(fallen(at(0, 1, 1, 0, 0, 0, 8, 8)));
  assert.ok(!fallen(at(0, 1, 1, 0.001, 0, 0, 8, 8)));
  assert.ok(!fallen(at(0, 1, 1.001, 0.001, 0, 0, 8, 8)));
});
