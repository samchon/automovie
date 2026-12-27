import assert from "node:assert/strict";
import { test } from "vitest";

import { readKktPanel } from "./readKktPanel";

test("a panel is packed once at third use and a changed factor starts cold", () => {
  const values = Float64Array.of(1, 3, -2, 5);
  let count = 0;
  const pack = () => {
    ++count;
    return values.slice();
  };
  const first = readKktPanel(pack);
  assert.equal(first(), undefined);
  assert.equal(first(), undefined);
  assert.equal(count, 0);
  const panel = first();
  assert.deepEqual(panel, values);
  assert.equal(count, 1);
  values[0] = 4;
  const next = readKktPanel(pack);
  assert.equal(next(), undefined);
  assert.equal(next(), undefined);
  assert.equal(first(), panel);
  assert.equal(count, 1);
  assert.deepEqual(next(), values);
  assert.equal(count, 2);
  assert.equal(first()![0], 1);
});
