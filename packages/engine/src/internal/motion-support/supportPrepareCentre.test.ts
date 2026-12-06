import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportPrepareCentre } from "./supportPrepareCentre";

describe("supportPrepareCentre", () => {
  test("sums the masses and weights their centres", () => {
    const centre = supportPrepareCentre()([
      { mass: 1, centre: { x: 0, y: 0, z: 0 } },
      { mass: 3, centre: { x: 4, y: 8, z: -4 } },
    ]);
    assert.deepEqual(centre, { success: true, value: { mass: 4, centre: { x: 3, y: 6, z: -3 } } });
  });
  test("refuses an empty or massless set", () => {
    const refusal = { success: false, reason: "no mass carries the centre" };
    assert.deepEqual(supportPrepareCentre()([]), refusal);
    assert.deepEqual(supportPrepareCentre()([{ mass: 0, centre: { x: 1, y: 1, z: 1 } }]), refusal);
  });
});
