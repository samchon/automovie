import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_F1_AURICLE_PARAMS } from "../HUMAN_F1_AURICLE_PARAMS";
import { HUMAN_F1_NOSE } from "../HUMAN_F1_NOSE";
import { HUMAN_F1_NOSTRIL } from "../HUMAN_F1_NOSTRIL";
import { buildHumanHeadRings } from "./buildHumanHeadRings";

test("the nasal and auricular charts preserve their own stations and arc directions", () => {
  assert.deepEqual(HUMAN_F1_NOSE.values.map((row) => row[2]),
    [26.21, 0.2097, -5.49, 17.21, 0.3119, -12.88, 0.7035, 0.3119, 0.3814, 0.6956]);
  assert.deepEqual(HUMAN_F1_AURICLE_PARAMS.values.map((row) => row[5]),
    [15.115, 4.405, 13.044, 28.736, -18.615, -15.21, -4.367, -29.785, 0.427, 0.448, 0.416, 0.376]);
  const mouth = HUMAN_F1_NOSTRIL.knots.indexOf(11);
  assert.ok(mouth > 0);
  for (const row of HUMAN_F1_NOSTRIL.values)
    assert.ok(row.slice(0, mouth).every((value) => value === row[mouth]));
});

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
