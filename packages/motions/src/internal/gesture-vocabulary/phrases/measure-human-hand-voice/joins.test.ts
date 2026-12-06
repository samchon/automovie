import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { IAssignment } from "./IAssignment";
import type { Instrument } from "./Instrument";
import { joins } from "./joins";

describe("joins", () => {
  const keys: Instrument = { type: "keys", prop: "piano", travel: 0.01 };
  const strings: Instrument = { type: "strings", prop: "violin" };
  test("joins every pair on a bowed string", () => {
    assert.equal(joins(strings, note("a", 2), note("a", 2)), true);
  });

  test("rejoins one site only open to open", () => {
    assert.equal(joins(keys, note("c4", 0), note("c4", 0)), true);
    assert.equal(joins(keys, note("c4", 2), note("c4", 2)), false);
    assert.equal(joins(keys, note("c4", 0), note("c4", 2)), false);
  });

  test("refuses one stopping finger moving between two sites", () => {
    assert.equal(joins(keys, note("c4", 2), note("d4", 2)), false);
    assert.equal(joins(keys, note("c4", 2), note("d4", 3)), true);
    assert.equal(joins(keys, note("c4", 2, "left"), note("d4", 2)), true);
    assert.equal(joins(keys, note("c4", 0), note("d4", 0)), true);
  });
});

function note(
  site: string,
  finger: number,
  side: "left" | "right" = "right",
): IAssignment {
  return { index: 0, pitch: 60, finger, at: 0, release: 1, side, site };
}
