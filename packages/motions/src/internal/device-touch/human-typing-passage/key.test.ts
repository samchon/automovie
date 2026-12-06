import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { key } from "./key";

/** The ISO/IEC 9995 key pitch, metres. */
const P: number = 0.01905;

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-15, `${actual} vs ${expected}`);
}

describe("key", () => {
  test("centres the home row's inner keys half a pitch either side of its middle", () => {
    const g = key("g");
    near(g.at.x, 0.5 * P);
    assert.equal(g.at.z, 0);
    assert.equal(g.side, "left");
    const h = key("h");
    near(h.at.x, -0.5 * P);
    assert.equal(h.side, "right");
  });

  test("staggers the top row a quarter key and the bottom row half a key", () => {
    // q: column 0 of the top row, a quarter key left of a: 4.75 pitches.
    const q = key("q");
    near(q.at.x, 4.75 * P);
    near(q.at.z, P);
    // m: column 6 of the bottom row, half a key right: −2 pitches.
    const m = key("m");
    near(m.at.x, -2 * P);
    near(m.at.z, -P);
    assert.equal(m.side, "right");
  });

  test("reads a capital as its letter and puts the space bar under the right thumb", () => {
    assert.deepEqual(key("G"), key("g"));
    const space = key(" ");
    near(space.at.x, -1.5 * P);
    near(space.at.z, -2 * P);
    assert.equal(space.side, "right");
  });

  test("refuses a key the letter rows have not", () => {
    assert.throws(
      () => key("1"),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "text",
    );
  });
});
