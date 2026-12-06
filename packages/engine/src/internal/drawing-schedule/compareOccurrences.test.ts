import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IOccurrence } from "./IOccurrence";
import { compareOccurrences } from "./compareOccurrences";

const occurrence = (overrides: Partial<IOccurrence>): IOccurrence =>
  ({
    id: "d1",
    kind: "door",
    model: "panel",
    width: 0.9,
    height: 2.1,
    basis: "model",
    ...overrides,
  }) as IOccurrence;

void test("orders by kind, model, width, height, basis, then id", (): void => {
  assert.equal(compareOccurrences(occurrence({}), occurrence({})), 0);
  assert.ok(compareOccurrences(occurrence({ kind: "door" }), occurrence({ kind: "window" })) < 0);
  assert.ok(compareOccurrences(occurrence({ model: "slab" }), occurrence({ model: "panel" })) > 0);
  assert.ok(compareOccurrences(occurrence({ width: 0.8 }), occurrence({ width: 0.9 })) < 0);
  assert.ok(compareOccurrences(occurrence({ height: 2.4 }), occurrence({ height: 2.1 })) > 0);
  assert.ok(compareOccurrences(occurrence({ id: "d2" }), occurrence({ id: "d10" })) > 0);
});

void test("orders an unmodelled occurrence by the text of its null model", (): void => {
  assert.ok(compareOccurrences(occurrence({ model: null }), occurrence({ model: "panel" })) < 0);
});
