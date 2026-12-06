import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chordShares } from "./chordShares";

describe("chordShares", () => {
  test("runs a two-point spine from 0 to 1", () => {
    assert.deepEqual(
      chordShares([
        { x: 0, y: 0, z: 0 },
        { x: 5, y: 0, z: 0 },
      ]),
      [0, 1],
    );
  });

  test("divides each cumulative chord by the total length", () => {
    // Chords of 3 m and 4 m: the middle point sits at 3 / 7.
    assert.deepEqual(
      chordShares([
        { x: 0, y: 0, z: 0 },
        { x: 3, y: 0, z: 0 },
        { x: 3, y: 4, z: 0 },
      ]),
      [0, 3 / 7, 1],
    );
  });
});
