import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDressingFields } from "./prepareDressingFields";

test("each request observes a missing declaration or field once and only on demand", (): void => {
  let visits: number = 0;
  const reads: string[] = [];
  for (const present of [false, true, false]) {
    visits = 0;
    reads.length = 0;
    const input = prepareDressingFields(() => {
      ++visits;
      return present ? {
        id: "coat",
        field(key) { reads.push(String(key)); return undefined; },
        child() { assert.fail("No nested declaration is requested"); },
      } : undefined;
    });
    assert.equal(visits, 0);
    for (let i: number = 0; i < 4; ++i) assert.equal(input.wearerOfDressing(), undefined);
    assert.deepEqual(reads, present ? ["wearer"] : []);
    for (let i: number = 0; i < 2; ++i) {
      assert.equal(input.dressing()?.id, present ? "coat" : undefined);
      assert.equal(input.stanceOfDressing(), undefined);
      assert.equal(input.layersOfDressing(), undefined);
    }
    assert.deepEqual(reads, present ? ["wearer", "stance", "layers"] : []);
    assert.equal(visits, 1);
  }
});
