import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGrowthRule } from "./IGrowthRule";
import { growLimbs } from "./growLimbs";
import { growthRounds } from "./growthRounds";

const LIMB = { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 2 } as const;

test("counts exactly what a rule without draws grows", (): void => {
  const rule: IGrowthRule = { seed: 1, first: "stem", radius: 0.1, rounds: 3, limbs: { stem: { ...LIMB,
    bears: [{ limb: "stem", count: 2, start: 1, size: 0.5 }, { limb: "leaf", count: 3 }] }, leaf: { ...LIMB, length: 0.25, sections: 1 } } };
  const counted = [...growthRounds(rule)];
  assert.deepEqual(counted, [
    { depth: 0, limb: "stem", count: 1, length: 1, sections: 2 },
    { depth: 1, limb: "stem", count: 2, length: 0.5, sections: 2 },
    { depth: 1, limb: "leaf", count: 3, length: 0.25, sections: 1 },
    { depth: 2, limb: "stem", count: 4, length: 0.25, sections: 2 },
    { depth: 2, limb: "leaf", count: 6, length: 0.125, sections: 1 },
  ]);
  const { wood } = growLimbs(rule);
  for (const { depth, limb, count } of counted)
    assert.equal(wood.filter((item): boolean => item.depth === depth && item.limb === limb).length, count);
});

test("counts no fewer and no shorter limbs than any seed grows", (): void => {
  const rule = (seed: number): IGrowthRule => ({ seed, first: "stem", radius: 0.1, rounds: 4, least: 0.1, limbs: { stem: { ...LIMB,
    bears: [{ limb: "stem", count: 4, start: 0.3, size: 0.6, shorter: 0.7, chance: 0.8, vary: { size: 0.4 } }] } } });
  const most: ReadonlyMap<number, { readonly count: number; readonly length: number }> =
    new Map([...growthRounds(rule(0))].map((kind) => [kind.depth, kind]));
  for (let seed: number = 0; seed < 10; ++seed) {
    const counts: Map<number, number> = new Map();
    for (const { depth, rows } of growLimbs(rule(seed)).wood) {
      counts.set(depth, (counts.get(depth) ?? 0) + 1);
      const [a, b] = [rows[0]!.translation, rows.at(-1)!.translation];
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) <= most.get(depth)!.length + 1e-12);
    }
    for (const [depth, count] of counts) assert.ok(count <= most.get(depth)!.count);
  }
});

test("walks no further than it is read", (): void => {
  const endless = growthRounds({ seed: 1, first: "stem", radius: 0.1, rounds: 0xffffffff,
    limbs: { stem: { ...LIMB, bears: [{ limb: "stem", start: 1 }] } } });
  let last: number = -1;
  for (const { depth } of endless) {
    assert.equal(depth, ++last);
    if (depth === 5) break;
  }
  assert.equal(last, 5);
});
