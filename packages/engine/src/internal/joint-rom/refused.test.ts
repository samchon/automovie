import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MARGIN } from "./MARGIN";
import { refused } from "./refused";

describe("refused", () => {
  test("refuses every swivel when the fitted reading stays above the margin", () => {
    // Readings at 0, 90 and 180 of the constant 1.
    assert.equal(refused([1, 1, 1]), "all");
  });

  test("refuses nothing when the reading stays at or below the margin", () => {
    assert.equal(refused([-1, -1, -1]), null);
  });

  test("refuses the arc where cos s exceeds the margin, centred on 0", () => {
    // cos s: 1 at 0, 0 at 90, -1 at 180.
    const arc = refused([1, 0, -1]);
    assert.ok(arc !== null && arc !== "all");
    const half: number = (Math.acos(MARGIN) * 180) / Math.PI;
    assert.ok(Math.abs(arc.from + half) <= 1e-9 && Math.abs(arc.to - half) <= 1e-9);
  });
});
