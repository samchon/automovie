import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("bends the toes away from the entry bend when the foot rises off its rest", () => {
    const toe = prepareBounceToe(body, "right", 12, rotation, ankle);
    const risen = toe(0, { ...ankle, y: ankle.y + 0.01 }, rotation);
    assert.ok(Number.isFinite(risen));
    assert.notEqual(risen, 12);
  });
});
