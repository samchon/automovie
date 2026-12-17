import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHumanCuffArmCurve } from "./prepareHumanCuffArmCurve";

test("the cuff uses the same elbow transit for timing and arbitrary-order playback", async () => {
  const body = await humanFixtureBody("m-average");
  const bend = 45;
  const required = Math.max(
    1.875 * bend / HUMAN_ARM_COORDINATE_RATES[3]!,
    Math.sqrt((10 / Math.sqrt(3)) * bend / HUMAN_ARM_COORDINATE_ACCELERATIONS[3]!),
  );
  for (const side of ["left", "right"] as const) {
    const curve = prepareHumanCuffArmCurve(body, side);
    for (const seconds of [0.25, 1]) {
      const { read, duration } = curve([1, 1 + seconds], [
        { [`${side}LowerArm`]: [30, 0, 0] },
        { [`${side}LowerArm`]: [30 + bend, 0, 0] },
      ]);
      assert.ok(Math.abs(duration - required) < 1e-12);
      for (const u of [1, 0.5, 0, 0.25, 0.5]) {
        const angle = read(1 + seconds * u).lower[0];
        const fraction = u ** 3 * (10 + u * (6 * u - 15));
        assert.ok(Math.abs(angle - (30 + bend * fraction)) < 1e-10);
      }
    }
  }
});
