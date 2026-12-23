import assert from "node:assert/strict";
import { test } from "vitest";

import { pacedSwings } from "./pacedSwings";

const nod = { head: [6, 0, 0] } as const;

test("a rate fills a longer time with more swings and keeps the way they go", () => {
  const shake = [{ angles: nod, repeat: { perMinute: 60, opposite: true } }];
  assert.deepEqual(pacedSwings(shake, 3), [{ angles: nod, repeat: { count: 3, opposite: true } }]);
  assert.deepEqual(pacedSwings(shake, 6), [{ angles: nod, repeat: { count: 6, opposite: true } }]);
});

test("a time shorter than one swing still holds one", () => {
  assert.deepEqual(pacedSwings([{ angles: nod, repeat: { perMinute: 20 } }], 0.5), [{ angles: nod, repeat: { count: 1 } }]);
});

test("a count stays as it is however long it lasts", () => {
  const twice = [{ angles: nod, repeat: { count: 2 } }];
  assert.deepEqual(pacedSwings(twice, 2), twice);
  assert.deepEqual(pacedSwings(twice, 20), twice);
});
