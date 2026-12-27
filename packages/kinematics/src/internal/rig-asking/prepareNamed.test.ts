import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareNamed } from "./prepareNamed";

test("each declaration is read once, as far as asked, and the first namesake wins", (): void => {
  for (const count of [32, 64]) {
    let reads: number = 0;
    const named = prepareNamed<{ readonly id: string }>();
    const list = Array.from({ length: count }, (_, index) => ({
      get id() { ++reads; return String(index % (count - 1)); },
    }));
    assert.equal(named(undefined, "0"), undefined);
    assert.equal(named([], "0"), undefined);
    assert.equal(named(list, "0"), list[0]);
    assert.equal(reads, 1);
    assert.equal(named(list, "missing"), undefined);
    for (let i = count - 2; i >= 0; --i) assert.equal(named(list, String(i)), list[i]);
    assert.equal(reads, count);
    assert.equal(named([...list].reverse(), "0"), list[count - 1]);
    assert.equal(reads, count + 1);
  }
});
