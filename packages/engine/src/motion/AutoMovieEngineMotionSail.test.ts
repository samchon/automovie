import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionSail as Sail } from "../index";

const boat: Sail.ISail = {
  hull: {
    mass: 900,
    length: 6,
    beam: 2,
    wetted: 12,
    metacentre: 1,
    keel: 1,
    depth: 1,
    vanishing: 75,
  },
  sails: [{ area: 10, height: 3 }],
  wind: { x: 0, y: 0, z: 8 },
  heading: 0,
};
const hull: Sail.IPlane = {
  mass: 600,
  beam: 2,
  centre: 2,
  speed: 16,
  deadrise: 0,
  draft: 0.4,
};

describe("AutoMovieEngineMotionSail", () => {
  test("balances downwind drive and wetted drag at zero heel", () => {
    const result = Sail.steady(boat);
    assert.ok(result.success);
    const { speed, heel, force } = result.value;
    assert.ok(speed > 0 && speed < 8);
    assert.ok(nclose(heel, 0, 1e-9));
    assert.ok(nclose(force.z, 48 * speed ** 2, 1e-8));
  });

  test("passes head to wind halfway through a symmetric tack", () => {
    const result = Sail.turn({
      before: { ...boat, heading: 130 },
      heading: 230,
      start: 3,
      rate: 10,
      acceleration: 5,
    });
    assert.ok(result.success);
    // Two-second ramps cover ten degrees each, leaving eight seconds at 10°/s.
    assert.equal(result.value.type, "tack");
    assert.ok(nclose(result.value.crossing, 9, 1e-8));
    assert.ok(nclose(result.value.at(9).heel, 0, 1e-8));
  });

  test("balances the planing pressure at the center of mass and measures rise from draft", () => {
    const result = Sail.plane(hull);
    const deeper = Sail.plane({ ...hull, draft: 0.65 });
    assert.ok(result.success && deeper.success);
    const { wetted, trim, rise } = result.value;
    const center =
      wetted * (0.75 - 1 / ((5.21 * 16 ** 2 * 2) / (9.81 * wetted ** 2) + 2.39));
    assert.ok(nclose(center, 2, 1e-8));
    assert.ok(nclose(deeper.value.rise - rise, 0.25, 1e-12));
    assert.equal(deeper.value.trim, trim);
    assert.equal(deeper.value.wetted, wetted);
  });

  test("refuses a negative waterline and the unstable flat-bottom trim", () => {
    const draft = Sail.plane({ ...hull, draft: -1 });
    assert.ok(!draft.success);
    assert.equal(draft.axis, "draft");
    const unstable = Sail.plane({
      ...hull,
      mass: (0.08 * 0.5 * 1000 * 16 ** 2 * 2 ** 2) / 9.81,
      centre: 0.5,
    });
    assert.ok(!unstable.success);
    assert.equal(unstable.type, "porpoise");
  });
});
