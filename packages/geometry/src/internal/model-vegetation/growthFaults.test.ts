import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGrowthRule } from "./IGrowthRule";
import { growthFaults } from "./growthFaults";

const stem = { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 2 } as const;
const rule: IGrowthRule = { seed: 1, first: "stem", radius: 0.1, rounds: 3, limbs: { stem } };
const paths = (over: Partial<IGrowthRule>): string[] => growthFaults({ ...rule, ...over }).map(({ path }) => path);

test("finds nothing in a whole rule", (): void => {
  assert.deepEqual(growthFaults(rule), []);
  assert.deepEqual(paths({ age: { stage: 0.5, onset: 0.49 }, least: 0.1, most: 9, pull: { direction: { x: 0, y: 1, z: 0 }, strength: -1 },
    fit: { height: 1, radius: 0.1, width: 2 }, first: [{ limb: "stem", count: 0 }, { limb: "stem", start: 1, end: 1 }] }), []);
});

test("names each field that cannot be followed, all at once", (): void => {
  assert.deepEqual(paths({ seed: 0.5, first: "bole", radius: 0, rounds: 0, least: 0, most: 0 }),
    [".seed", ".first", ".radius", ".rounds", ".least", ".most"]);
  assert.deepEqual(paths({ first: [] }), [".first"]);
  assert.deepEqual(paths({ limbs: { stem: { ...stem, length: 0, taper: 1.5, sections: 0, sides: 2 } } }),
    ["length", "taper", "sections", "sides"].map((name) => `.limbs["stem"].${name}`));
  // An onset of a half times the two limbs that bear the last one reaches one exactly.
  assert.deepEqual(paths({ age: { stage: 1.5, onset: 0.5 } }), [".age.stage", ".age.onset"]);
  assert.deepEqual(paths({ pull: { direction: { x: 0, y: 0, z: 0 }, strength: 1 }, fit: { height: 0, radius: 0, width: 0 } }),
    [".pull.direction", ".fit.height", ".fit.radius", ".fit.width"]);
});

test("names each field of a bearing, and two of one name", (): void => {
  assert.deepEqual(paths({ first: [{ limb: "twig", count: 1.5, start: 2, end: 0.5, radius: 0, size: 0, shorter: 2, chance: -1,
    vary: { size: 1, angle: -1, turn: -1 } }] }),
  ["limb", "count", "start", "end", "radius", "size", "shorter", "chance", "vary.size", "vary.angle", "vary.turn"]
    .map((name) => `.first[0].${name}`));
  // The second one's place in the list is the first one's name.
  assert.deepEqual(paths({ limbs: { stem: { ...stem, bears: [{ id: "1", limb: "stem" }, { limb: "stem" }] } } }),
    ['.limbs["stem"].bears[1].id']);
});
