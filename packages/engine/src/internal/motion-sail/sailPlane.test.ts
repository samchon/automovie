import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { AutoMovieEngineMotionSail } from "../../motion/AutoMovieEngineMotionSail";
import { sailPlane } from "./sailPlane";

describe("sailPlane", () => {
  const hull: AutoMovieEngineMotionSail.IPlane = { mass: 600, beam: 2, centre: 2, speed: 16, deadrise: 0, draft: 0.4 };

  test("balances the planing pressure at the centre of mass and measures rise from draft", () => {
    const result = sailPlane(hull);
    const deeper = sailPlane({ ...hull, draft: 0.65 });
    assert.ok(result.success && deeper.success);
    const { wetted, trim, rise } = result.value;
    const centre: number = wetted * (0.75 - 1 / ((5.21 * 16 ** 2 * 2) / (9.81 * wetted ** 2) + 2.39));
    assert.ok(nclose(centre, 2, 1e-8));
    assert.ok(nclose(deeper.value.rise - rise, 0.25, 1e-12));
    assert.equal(deeper.value.trim, trim);
    assert.equal(deeper.value.wetted, wetted);
  });

  test("meets Savitsky's flat-plate lift equation at the solved trim", () => {
    const result = sailPlane(hull);
    assert.ok(result.success);
    const ratio: number = result.value.wetted / 2;
    const froude: number = 16 / Math.sqrt(9.81 * 2);
    const lift: number = (600 * 9.81) / (0.5 * 1000 * 16 ** 2 * 2 ** 2);
    const savitsky: number = result.value.trim ** 1.1 * (0.012 * Math.sqrt(ratio) + (0.0055 * ratio ** 2.5) / froude ** 2);
    assert.ok(nclose(savitsky, lift, 1e-12));
    const pitch: number = (result.value.trim * Math.PI) / 180;
    assert.ok(result.value.resistance > 600 * 9.81 * Math.tan(pitch));
  });

  test("refuses a negative waterline, the unstable flat-bottom trim and speeds off the planing range", () => {
    const draft = sailPlane({ ...hull, draft: -1 });
    assert.ok(!draft.success && draft.axis === "draft");
    const unstable = sailPlane({ ...hull, mass: (0.08 * 0.5 * 1000 * 16 ** 2 * 2 ** 2) / 9.81, centre: 0.5 });
    assert.ok(!unstable.success && unstable.type === "porpoise");
    const slow = sailPlane({ ...hull, speed: 1 });
    assert.ok(!slow.success && slow.type === "speed");
    assert.ok(slow.feasible !== null && slow.feasible.type === "range");
    assert.ok(nclose(slow.feasible.minimum!, 0.6 * Math.sqrt(9.81 * 2), 1e-15));
    assert.ok(nclose(slow.feasible.maximum!, 13 * Math.sqrt(9.81 * 2), 1e-15));
    const mass = sailPlane({ ...hull, mass: 0 });
    assert.ok(!mass.success && mass.type === "size" && mass.axis === "mass");
    const deadrise = sailPlane({ ...hull, deadrise: 61 });
    assert.ok(!deadrise.success && deadrise.axis === "deadrise");
    const aft = sailPlane({ ...hull, centre: 100 });
    assert.ok(!aft.success && aft.type === "size" && aft.axis === "centre");
  });
});
