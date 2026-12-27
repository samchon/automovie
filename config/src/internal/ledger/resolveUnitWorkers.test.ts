import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveUnitWorkers } from "./resolveUnitWorkers.ts";

describe("resolveUnitWorkers", (): void => {
  test("bounds default workers to leave one core free and cap memory growth", (): void => {
    assert.equal(resolveUnitWorkers(1), 1);
    assert.equal(resolveUnitWorkers(2), 1);
    assert.equal(resolveUnitWorkers(3), 2);
    assert.equal(resolveUnitWorkers(4), 3);
    assert.equal(resolveUnitWorkers(16), 3);
  });

  test("honors valid positive integer overrides and ignores malformed values", (): void => {
    assert.equal(resolveUnitWorkers(4, "1"), 1);
    assert.equal(resolveUnitWorkers(4, "2"), 2);
    assert.equal(resolveUnitWorkers(4, "4"), 4);
    assert.equal(resolveUnitWorkers(4, "0"), 3);
    assert.equal(resolveUnitWorkers(4, "-2"), 3);
    assert.equal(resolveUnitWorkers(4, "1.5"), 3);
    assert.equal(resolveUnitWorkers(4, "auto"), 3);
    assert.equal(resolveUnitWorkers(4, ""), 3);
  });
});
