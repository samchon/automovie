import assert from "node:assert/strict";
import { test } from "vitest";

import { pressedKeys } from "./pressedKeys";

for (const count of [8, 16])
  for (const groups of [1, 2, count])
    test(`groups ${count} keys in ${groups} banks without copying earlier caps`, () => {
      const keys = Array.from({ length: count }, (_, i) => ({
        name: `key${i}`,
        site: `face${i}`,
        control: `press${i}`,
        x: i * 0.05,
        z: 0,
        diameter: 0.01 + (i % groups) * 0.001,
      }));
      const caps = new Set(keys);
      let installed = 0;
      let copied = 0;
      const set = Map.prototype.set;
      let banks: ReturnType<typeof pressedKeys>;
      try {
        Map.prototype.set = function (key: unknown, value: unknown) {
          if (Array.isArray(value) && caps.has(value[0])) {
            installed++;
            copied += value.length - 1;
          }
          return set.call(this, key, value);
        };
        banks = pressedKeys({ width: 1.6, depth: 0.12 }, { height: 0.01, stroke: 0.004 }, keys);
      } finally {
        Map.prototype.set = set;
      }
      assert.equal(Object.keys(banks).length, groups);
      for (const [i, key] of keys.entries()) {
        const bank = banks[`key${i % groups}Bank`]!;
        assert.equal(bank.controls![key.control], key.name);
        assert.equal(bank.sites![key.site], key.name);
      }
      assert.deepEqual({ installed, copied }, { installed: groups, copied: 0 });
    });
