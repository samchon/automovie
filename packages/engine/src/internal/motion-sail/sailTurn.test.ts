import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { AutoMovieEngineMotionSail } from "../../motion/AutoMovieEngineMotionSail";
import { sailTurn } from "./sailTurn";

describe("sailTurn", () => {
  const boat: AutoMovieEngineMotionSail.ISail = {
    hull: { mass: 900, length: 6, beam: 2, wetted: 12, metacentre: 1, keel: 1, depth: 1, vanishing: 75 },
    sails: [{ area: 10, height: 3 }],
    wind: { x: 0, y: 0, z: 8 },
    heading: 0,
  };

  test("passes head to wind halfway through a symmetric tack", () => {
    const result = sailTurn({ before: { ...boat, heading: 130 }, heading: 230, start: 3, rate: 10, acceleration: 5 });
    assert.ok(result.success);
    // Two-second ramps cover ten degrees each, leaving eight seconds at 10°/s.
    assert.equal(result.value.type, "tack");
    assert.ok(nclose(result.value.end, 15, 1e-12));
    assert.ok(nclose(result.value.crossing, 9, 1e-8));
    assert.ok(nclose(result.value.at(9).heel, 0, 1e-8));
    assert.equal(result.value.at(0).heading, 130);
    assert.equal(result.value.at(20).heading, 230);
  });

  test("jibes through the stern and blends the sail force linearly", () => {
    const result = sailTurn({ before: { ...boat, heading: 50 }, heading: -50, start: 0, rate: 10, acceleration: 5 });
    assert.ok(result.success);
    assert.equal(result.value.type, "jibe");
    assert.ok(nclose(result.value.crossing, 6, 1e-8));
    const first = result.value.at(0).force;
    const last = result.value.at(result.value.end).force;
    const middle = result.value.at(result.value.crossing).force;
    assert.ok(nclose(middle.x, (first.x + last.x) / 2, 1e-6));
    assert.ok(nclose(middle.z, (first.z + last.z) / 2, 1e-6));
  });

  test("refuses bad rates, a turn that crosses neither wind line and still air", () => {
    const rate = sailTurn({ before: boat, heading: 90, start: 0, rate: 0, acceleration: 1 });
    assert.ok(!rate.success && rate.type === "size" && rate.axis === "rate");
    const acceleration = sailTurn({ before: boat, heading: 90, start: 0, rate: 1, acceleration: -1 });
    assert.ok(!acceleration.success && acceleration.axis === "acceleration");
    const reach = sailTurn({ before: { ...boat, heading: 130 }, heading: 150, start: 0, rate: 10, acceleration: 5 });
    assert.ok(!reach.success && reach.type === "luff");
    const calm = sailTurn({ before: { ...boat, wind: { x: 0, y: 0, z: 0 } }, heading: 90, start: 0, rate: 10, acceleration: 5 });
    assert.ok(!calm.success && calm.type === "luff");
  });
});
