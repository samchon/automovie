import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDrive as Drive } from "./AutoMovieArchetypeDrive";

test("one stroke template drives three unrelated runners", () => {
  for (const [leader, follower] of [["pedal", "treadle"], ["wheel", "piston"], ["handle", "jaw"]] as const) {
    const pair = { id: follower + "Stroke", leader, follower };
    assert.deepEqual(Drive.crank(pair, { crank: 0.04, rod: 0.12 }), {
      id: pair.id, type: "rod", crank: 0.04, rod: 0.12,
      leader: { of: leader }, follower: { of: follower },
    });
    const gear = Drive.gear(pair, 12, 36);
    assert.equal(gear.terms[1]!.factor, 1 / 3);
    assert.deepEqual(Drive.brake(pair, { least: 0, most: 0 }).locked, { of: follower });
    assert.equal(Drive.step(pair, 45, -60).oneWay?.toward, "smaller");
  }
});

test("a crank turns twice without a jump at either dead center", () => {
  const stroke = Drive.crank({ id: "pump", leader: "wheel", follower: "plunger" },
    { crank: 0.04, rod: 0.12 });
  // Independent geometric reference for the endpoints of the declared rod.
  for (const angle of [0, 180, 360, 540, 720]) {
    const expected = angle % 360 === 0 ? 0.16 : 0.08;
    for (const side of [-1, 0, 1]) {
      const t = (angle + side * 1e-5) * Math.PI / 180;
      const centre = stroke.crank * Math.cos(t);
      const cross = stroke.crank * Math.sin(t);
      assert.ok(Math.abs(Math.hypot(expected - centre, cross) - stroke.rod) < 1e-12);
    }
  }
});
