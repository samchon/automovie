import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { cutHumanContact } from "./cutHumanContact";

/** A left-foot plant on the ground from 1 to 5 s. */
const PLANT: IAutoMovieMotionHumanPreparedContact = {
  part: "leftFoot",
  kind: "plant",
  start: 1,
  end: 5,
  support: { kind: "ground" },
};

test("removes ordered spans from a contact and keeps the pieces between them", () => {
  assert.deepEqual(
    cutHumanContact(PLANT, [
      { start: 2, end: 3 },
      { start: 3.5, end: 4 },
    ]).map(({ start, end }) => [start, end]),
    [
      [1, 2],
      [3, 3.5],
      [4, 5],
    ],
  );
  // A span covering the start or the end trims that side.
  assert.deepEqual(
    cutHumanContact(PLANT, [{ start: 0, end: 2 }]).map(({ start, end }) => [start, end]),
    [[2, 5]],
  );
  assert.deepEqual(
    cutHumanContact(PLANT, [{ start: 4, end: 9 }]).map(({ start, end }) => [start, end]),
    [[1, 4]],
  );
  // Each piece keeps the contact's other fields.
  assert.deepEqual(cutHumanContact(PLANT, [{ start: 4, end: 9 }])[0], { ...PLANT, end: 4 });
});

test("returns the contact itself when no span reaches into it, and nothing when one covers it", () => {
  for (const spans of [[], [{ start: 6, end: 7 }], [{ start: 2, end: 2 }], [{ start: 0, end: 1 }]])
    assert.deepEqual(cutHumanContact(PLANT, spans), [PLANT]);
  assert.deepEqual(cutHumanContact(PLANT, [{ start: 0, end: 6 }]), []);
});

test("drops a sliver no longer than a nanosecond", () => {
  assert.deepEqual(
    cutHumanContact(PLANT, [{ start: 1 + 0.5e-9, end: 5 - 0.5e-9 }]),
    [],
  );
});
