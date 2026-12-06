import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bladeBoatOars } from "./bladeBoatOars";

describe("bladeBoatOars", (): void => {
  test("takes the blade of the Fyne oar nearest 25/7 of half the span plus 2 in", (): void => {
    // A 1.4 m span: (0.7 + 0.0508) * 25 / 7 = 2.6814 m, nearest the 9 ft (2.7432 m) oar.
    assert.deepEqual(bladeBoatOars(1.4), { bladeLength: 0.6, bladeWidth: 0.115 });
    // A 1 m span: 1.9671 m, nearest the 6.5 ft (1.9812 m) oar.
    assert.deepEqual(bladeBoatOars(1), { bladeLength: 0.54, bladeWidth: 0.112 });
    // A 2 m span: 3.7529 m, past the longest, the 10 ft oar.
    assert.deepEqual(bladeBoatOars(2), { bladeLength: 0.7, bladeWidth: 0.12 });
  });
});
