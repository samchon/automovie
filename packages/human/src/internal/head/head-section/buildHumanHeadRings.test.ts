import assert from "node:assert/strict";
import { test } from "vitest";

import { buildHumanHeadRings } from "./buildHumanHeadRings";

test("an asymmetric rim preserves both offsets and rejects reversed stations", () => {
  const contacts = [[3, 1, 0.4], [1, 2, 0.45], [-3, -1, 0.35], [0, -2, 0.5]] as const;
  const original = [1, ...contacts] as const;
  const next = [2, [4, 1, 0.4], contacts[1], contacts[2], contacts[3]] as const;
  const { knots, values } = buildHumanHeadRings([original, next]);
  assert.deepEqual(knots, [1, 2]);
  assert.deepEqual(values[0], [3, 4]);
  for (const row of values.slice(1)) assert.equal(row[0], row[1]);
  assert.throws(() => buildHumanHeadRings([next, original]), /increase/u);
});
