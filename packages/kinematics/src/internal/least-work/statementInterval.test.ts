import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { holdsAt } from "../staged-motion/holdsAt";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { neverComes } from "../test/trial/neverComes";
import { timeStaging } from "../test/trial/timeStaging";
import { statementInterval } from "./statementInterval";

describe("the seconds of a statement", (): void => {
  const never = neverComes("never");
  const { staging: { moments }, schedule: { seconds } } = timeStaging({
    ...TRIAL_SETTING, id: "seconds", end: atMoment("stops"), bodies: [never.body],
    statements: [momentAt("stops", 4), momentAt("from", 1), momentAt("to", 3), momentAt("same", 1), never.event],
  });
  // A statement that never begins names no moment any more, but its moment stays in the list without a second.
  const numberOf = (id: string): number => {
    const number: number = moments.findIndex(({ statement }) => statement?.path[0] === id);
    assert.ok(number >= 0, id);
    return number;
  };
  const [FROM, TO, SAME, NEVER] = [numberOf("from"), numberOf("to"), numberOf("same"), numberOf("never")];
  // Number 0 is the begin of the staging and number 1 its end.
  const read = (from: number, to: number, cuts: readonly number[] = []) =>
    statementInterval({ from, to, cuts: Int32Array.from(cuts) }, { seconds });

  test("run from its begin to its end, or to what calls it off", (): void => {
    assert.deepEqual(read(FROM, TO), { start: 1, end: 3 });
    assert.deepEqual(read(0, 1, [NEVER, TO]), { start: 0, end: 3 });
    assert.deepEqual(read(FROM, NEVER), { start: 1, end: 4 });
  });

  test("are none for one that never begins, and for one that is called off at its begin", (): void => {
    assert.equal(read(NEVER, TO), null);
    assert.equal(read(FROM, TO, [SAME]), null);
    assert.equal(read(FROM, FROM, [SAME]), null);
    assert.equal(read(TO, FROM), null);
  });

  test("are one second for what is stated for a moment, and for all in one still pose", (): void => {
    assert.deepEqual(read(FROM, FROM), { start: 1, end: 1 });
    assert.equal(read(FROM, SAME), null);
    assert.deepEqual(
      statementInterval({ from: 0, to: 1, cuts: new Int32Array() }, { seconds: Float64Array.of(0, 0) }),
      { start: 0, end: 0 },
    );
  });

  test("hold at a border from one side, and those of a moment from the right", (): void => {
    const [long, short] = [{ start: 1, end: 3 }, { start: 1, end: 1 }];
    assert.deepEqual([1, 3].map((second) => holdsAt(long, second, "right")), [true, false]);
    assert.deepEqual([1, 3].map((second) => holdsAt(long, second, "left")), [false, true]);
    assert.deepEqual((["left", "right"] as const).map((side) => holdsAt(short, 1, side)), [false, true]);
  });
});
