import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpAdmit } from "./warpAdmit";

describe("warpAdmit", () => {
  const limits = { stretch: 0.25, turn: 30 };
  test("admits a correction within both limits, the limits included", () => {
    assert.deepEqual(warpAdmit({ translation: { x: 3, y: 0, z: 4 }, yaw: -30 }, 20, limits), { success: true });
  });
  test("refuses a translation longer than stretch times travel", () => {
    assert.deepEqual(warpAdmit({ translation: { x: 3, y: 0, z: 4 }, yaw: 0 }, 16, limits), {
      success: false, type: "stretch", asked: 5, limit: 4,
    });
  });
  test("refuses a yaw beyond the turn limit by its magnitude", () => {
    assert.deepEqual(warpAdmit({ translation: { x: 0, y: 0, z: 0 }, yaw: -45 }, 1, limits), {
      success: false, type: "turn", asked: 45, limit: 30,
    });
  });
  test("checks the stretch before the turn", () => {
    const refused = warpAdmit({ translation: { x: 0, y: 2, z: 0 }, yaw: 90 }, 1, limits);
    assert.equal(refused.success === false && refused.type, "stretch");
  });
});
