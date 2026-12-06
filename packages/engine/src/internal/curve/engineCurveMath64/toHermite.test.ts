import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toHermite } from "./toHermite";

describe("toHermite", () => {
  const line: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];

  test("inverts the Hermite controls over the chart width", () => {
    const back = toHermite(line, 1);
    assert.deepEqual(back, {
      start: [0, 0, 0],
      end: [3, 0, 0],
      startDerivative: [3, 0, 0],
      endDerivative: [3, 0, 0],
    });
    assert.notEqual(back.start, line[0]);
    assert.deepEqual(toHermite(line, 2).startDerivative, [1.5, 0, 0]);
  });

  test("refuses a nonpositive width and a non-cubic net", () => {
    assert.throws(() => toHermite(line, 0), /positive cubic Hermite chart width/);
    assert.throws(() => toHermite(line.slice(0, 3), 1), /Exactly four/);
    assert.throws(
      () => toHermite([[0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], 1),
      /Exactly four/,
    );
  });
});
