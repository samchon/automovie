import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { partition } from "./partition";

describe("partition", () => {
  const line: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];

  test("cuts by relative widths that need not sum to one", () => {
    // Widths 1:1:2 of a uniform line from 0 to 3 end at 0.75, 1.5 and 3.
    const pieces = partition(line, [1, 1, 2]);
    assert.equal(pieces.length, 3);
    const ends: [number, number][] = [
      [0, 0.75],
      [0.75, 1.5],
      [1.5, 3],
    ];
    pieces.forEach((piece, i) => {
      assert.ok(Math.abs(piece[0]![0] - ends[i]![0]) < 1e-12);
      assert.ok(Math.abs(piece[3]![0] - ends[i]![1]) < 1e-12);
    });
  });

  test("returns a fresh copy for one width", () => {
    const [only] = partition(line, [5]);
    assert.deepEqual(only, line);
    assert.notEqual(only![0], line[0]);
  });

  test("refuses a nonpositive width", () => {
    assert.throws(() => partition(line, [1, 0]), /Positive actual phase widths/);
    assert.throws(() => partition(line, [-1, 2]), /Positive actual phase widths/);
  });
});
