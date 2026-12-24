import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { holdsAt } from "../staged-motion/holdsAt";
import { statementInterval } from "./statementInterval";

describe("the seconds of a statement", (): void => {
  // The begin and the end of the staging, then the moments that statements name.
  const seconds: Float64Array = Float64Array.of(0, 4, 1, 3, 1, Number.NaN);
  const [FROM, TO, SAME, NEVER] = [2, 3, 4, 5] as const;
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
