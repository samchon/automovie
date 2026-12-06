import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IShift } from "./human-physics/IShift";
import { HumanPhysicsAdmitWindow } from "./HumanPhysicsAdmitWindow";

describe("HumanPhysicsAdmitWindow", () => {
  function shift(ramp: IShift["ramp"]): IShift {
    return {
      by: "hips",
      weight: 0.8,
      from: { event: "start" },
      to: { event: "end" },
      ramp,
    };
  }

  test("admits a span long enough for both ramps as it is", () => {
    const ramp = { in: 0.25, out: 0.5 };
    assert.deepEqual(HumanPhysicsAdmitWindow(shift(ramp), 1, 2), {
      by: "hips",
      start: 1,
      end: 2,
      weight: 0.8,
      ramp,
    });
  });

  test("shrinks both ramps by one ratio to fit a short span", () => {
    // 0.5 and 1.5 s of ramp over one second: a quarter and three quarters.
    const window = HumanPhysicsAdmitWindow(shift({ in: 0.5, out: 1.5 }), 2, 3);
    assert.ok(window !== null);
    assert.ok(Math.abs(window.ramp.in - 0.25) < 1e-12);
    assert.ok(Math.abs(window.ramp.out - 0.75) < 1e-12);
    assert.equal(window.start, 2);
    assert.equal(window.end, 3);
  });

  test("keeps the ratio of ramps too large to add", () => {
    const window = HumanPhysicsAdmitWindow(
      shift({ in: Number.MAX_VALUE, out: Number.MAX_VALUE }),
      0,
      4,
    );
    assert.ok(window !== null);
    assert.equal(window.ramp.in, 2);
    assert.equal(window.ramp.out, 2);
  });

  test("admits an instant only without ramps, and no reversed span", () => {
    assert.deepEqual(HumanPhysicsAdmitWindow(shift({ in: 0, out: 0 }), 1, 1), {
      by: "hips",
      start: 1,
      end: 1,
      weight: 0.8,
      ramp: { in: 0, out: 0 },
    });
    assert.equal(HumanPhysicsAdmitWindow(shift({ in: 0.1, out: 0 }), 1, 1), null);
    assert.equal(HumanPhysicsAdmitWindow(shift({ in: 0, out: 0 }), 2, 1), null);
  });
});
