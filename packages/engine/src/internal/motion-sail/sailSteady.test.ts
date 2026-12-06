import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { AutoMovieEngineMotionSail } from "../../motion/AutoMovieEngineMotionSail";
import { sailSteady } from "./sailSteady";

describe("sailSteady", () => {
  const boat: AutoMovieEngineMotionSail.ISail = {
    hull: { mass: 900, length: 6, beam: 2, wetted: 12, metacentre: 1, keel: 1, depth: 1, vanishing: 75 },
    sails: [{ area: 10, height: 3 }],
    wind: { x: 0, y: 0, z: 8 },
    heading: 0,
  };

  test("balances downwind drive against ½ρ·0.008·S·v² at zero heel", () => {
    const result = sailSteady(boat);
    assert.ok(result.success);
    const { speed, heel, force } = result.value;
    // Drive ratio √(1.225·A / (ρ·0.008·S)); the apparent wind is 8 − v.
    const drive: number = Math.sqrt((1.225 * 10) / (1000 * 0.008 * 12));
    assert.ok(nclose(speed, (8 * drive) / (1 + drive), 1e-12));
    assert.ok(nclose(heel, 0, 1e-9));
    assert.ok(nclose(force.z, 48 * speed ** 2, 1e-8));
    assert.ok(nclose(result.value.apparent.z, 8 - speed, 1e-9));
  });

  test("mirrors speed, heel and tack between port and starboard beam reaches", () => {
    const port = sailSteady({ ...boat, heading: -90 });
    const starboard = sailSteady({ ...boat, heading: 90 });
    assert.ok(port.success && starboard.success);
    assert.ok(nclose(port.value.speed, starboard.value.speed, 1e-12));
    assert.ok(nclose(port.value.heel, -starboard.value.heel, 1e-12));
    assert.ok(starboard.value.heel !== 0);
    assert.equal(port.value.tack, "port");
    assert.equal(starboard.value.tack, "starboard");
    assert.ok(nclose(port.value.boom, -starboard.value.boom, 1e-12));
  });

  test("refuses bad sizes, a luffing heading and a capsize", () => {
    const mass = sailSteady({ ...boat, hull: { ...boat.hull, mass: 0 } });
    assert.ok(!mass.success && mass.type === "size" && mass.axis === "hull.mass");
    const sails = sailSteady({ ...boat, sails: [] });
    assert.ok(!sails.success && sails.type === "size" && sails.axis === "sails");
    const luff = sailSteady({ ...boat, heading: 180 });
    assert.ok(!luff.success);
    assert.equal(luff.type, "luff");
    assert.ok(luff.feasible !== null && luff.feasible.type === "range");
    assert.equal(luff.feasible.maximum! - luff.feasible.minimum!, 360 - 50);
    const capsize = sailSteady({ ...boat, heading: 90, hull: { ...boat.hull, vanishing: 1e-6 } });
    assert.ok(!capsize.success && capsize.type === "capsize");
  });
});
