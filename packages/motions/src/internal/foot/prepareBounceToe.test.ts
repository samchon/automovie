import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBounceToe } from "./prepareBounceToe";

describe("prepareBounceToe", async () => {
  const body = await humanFixtureBody("m-average");
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10);
  const ankle = { x: 0.1, y: 0.09, z: 0 };

  test("keeps the entry toe bend plus the rock while the foot rests where it entered", () => {
    const toe = prepareBounceToe(body, "left", 12, rotation, ankle);
    assert.ok(Math.abs(toe(0, ankle, rotation) - 12) < 1e-9);
    assert.ok(Math.abs(toe(5, ankle, rotation) - 17) < 1e-9);
  });

  test("counter-rotates the toes further downward as the ankle rises and shifts linearly with rock angle", () => {
    const toe = prepareBounceToe(body, "right", 12, rotation, ankle);
    const risen1: number = toe(0, { ...ankle, y: ankle.y + 0.01 }, rotation);
    const risen2: number = toe(0, { ...ankle, y: ankle.y + 0.02 }, rotation);
    const risenWithRock: number = toe(5, { ...ankle, y: ankle.y + 0.01 }, rotation);
    assert.ok(risen1 < 12, `expected downward counter-rotation, got ${risen1}`);
    assert.ok(risen2 < risen1, `expected deeper counter-rotation at +0.02 m, got ${risen2} vs ${risen1}`);
    assert.ok(Math.abs(risenWithRock - (risen1 + 5)) < 1e-9);
  });
});
