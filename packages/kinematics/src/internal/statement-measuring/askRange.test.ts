import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { askRange } from "./askRange";

test.each([16, 32])("an equality reads one side of one piece among %i cuts", (count) => {
  let visits: number = 0;
  let pieces: number = 0;
  const cuts = new Proxy(Array.from({ length: count }, (_, i) => i), {
    get(target, field, receiver) {
      if (typeof field === "string" && /^\d+$/.test(field)) ++visits;
      return Reflect.get(target, field, receiver);
    },
  });
  const bound: IMeasureBound = {
    cuts,
    from(second) {
      ++pieces;
      return Float64Array.of(second, 2, 0, 0);
    },
  };
  for (const second of [count - 1, 0, count / 2, 1]) {
    for (const side of ["left", "right"] as const) {
      visits = pieces = 0;
      const seen = askRange({ least: bound, most: bound }, second, side);
      const left = side === "left";
      const value = left && second > 0 ? second + 1 : second;
      const rate = left && second === 0 ? 0 : 2;
      assert.deepEqual(seen, { least: value, most: value, leastRate: rate, mostRate: rate });
      assert.equal(pieces, 1);
      assert.ok(visits <= (left ? Math.ceil(Math.log2(count)) + 2 : 0));
    }
  }
  visits = pieces = 0;
  const separate = askRange({ least: bound, most: { ...bound } }, 1, "left");
  assert.equal(separate.least, 2);
  assert.equal(pieces, 2);
  assert.ok(visits > Math.ceil(Math.log2(count)) + 2);
});
