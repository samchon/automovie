import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDefence } from "./readDefence";

const source = { type: "cited", citation: "Fixed reaction for this synthetic clock." } as const;
function seconds(value: number) {
  return { key: "value", unit: "s", axis: "reaction", novice: value, elite: value, source } as const;
}
const request = { type: "reaction", against: { performer: "a", action: "jab" }, movement: 0.15,
  reading: { mean: seconds(0.25), deviation: seconds(0), tail: seconds(0),
    lead: { least: seconds(0.125), most: seconds(0.125) } } } as const;
const defender = { seed: "trial", proficiency: { type: "level", level: "trained" } } as const;

test("the opponent's launch and telegraph determine the read independently of the defender opening", () => {
  const attack = { launch: 2, telegraph: 0.5 };
  assert.equal(readDefence(request, defender, attack), 2.1875);
  assert.equal(readDefence(request, defender, { ...attack, telegraph: 0 }), 2.25);
  assert.equal(readDefence(request, defender, { ...attack, telegraph: 2 }), null);
  assert.equal(readDefence({ ...request, reading: { ...request.reading, tail: seconds(-1) } }, defender, attack), null);
});

test("a seeded response follows its own occurrence when the attack moves", () => {
  const attack = { launch: 0, telegraph: 0 };
  const reaction = { ...request, reading: undefined };
  const delay = readDefence(reaction, defender, attack);
  assert.ok(delay !== null && delay > 0);
  assert.notEqual(readDefence(reaction, { ...defender, seed: "other" }, attack), delay);
  assert.ok(nclose(readDefence(reaction, defender, { ...attack, launch: 2 })!, delay + 2, Number.EPSILON));
  assert.equal(readDefence(reaction, defender, attack), delay);
});
