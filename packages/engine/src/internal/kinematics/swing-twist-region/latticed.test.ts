import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HALVINGS } from "./HALVINGS";
import { latticed } from "./latticed";
import { SCAN } from "./SCAN";

const STEP: number = SCAN / 2 ** HALVINGS;

describe("latticed", () => {
  test("finds the last lattice swing inside the region past a cell", () => {
    const edge: number = 10 + 600000 * STEP;
    assert.equal(latticed((swing: number): boolean => swing <= edge, 10, 5, 10.5), edge);
  });

  test("ends one lattice step short of a scan when the whole scan is inside", () => {
    assert.equal(latticed(() => true, 10, 5, 11), 10 + (2 ** HALVINGS - 1) * STEP);
  });

  test("stops at the last lattice swing before the scan ends", () => {
    assert.equal(latticed(() => true, 10, 5, 10 + 3 * STEP), 10 + 3 * STEP);
  });

  test("has no edge without a covered prefix, a scan end, a positive cell or an inside cell", () => {
    const inside = (): boolean => true;
    assert.equal(latticed(inside, 10, null, 10.5), null);
    assert.equal(latticed(inside, 10, 5, null), null);
    assert.equal(latticed(inside, 0, -1, 10.5), null);
    assert.equal(latticed(inside, 10, 9.995, 10.5), null);
    assert.equal(latticed(inside, 10, 5, 9), null);
    assert.equal(latticed(() => false, 10, 5, 10.5), null);
  });
});
