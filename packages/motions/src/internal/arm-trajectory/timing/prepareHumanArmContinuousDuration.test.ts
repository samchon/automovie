import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "./HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "./HUMAN_ARM_COORDINATE_RATES";
import { closeHumanArmPaceDuration } from "./closeHumanArmPaceDuration";
import { prepareHumanArmContinuousDuration } from "./prepareHumanArmContinuousDuration";

test("a changing phase adds acceleration even on a straight constant-speed chart", () => {
  const times = [0, 1];
  const phase = { speed: 4 / 3, acceleration: 8 };
  const travel = 10;
  const duration = prepareHumanArmContinuousDuration({ times, phase }, () => ({
    velocities: [[[travel], [travel]]],
    accelerations: [[[0], [0]]],
  }));
  const expected = Math.sqrt(travel * phase.acceleration / HUMAN_ARM_COORDINATE_ACCELERATIONS[0]!);
  assert.ok(Math.abs(duration([[[0], [travel]]]) - expected) < 1e-12);
});

/** One rest-to-rest quintic has fixed velocity and acceleration peaks. */
test("measures a continuous duration through changes in the authored clock", () => {
  const travel = 45;
  const expected = Math.max(
    1.875 * travel / HUMAN_ARM_COORDINATE_RATES[0]!,
    Math.sqrt((10 / Math.sqrt(3)) * travel / HUMAN_ARM_COORDINATE_ACCELERATIONS[0]!),
  );
  const rest = [[0]];
  const back = [[travel]];
  for (const authored of [0.2, 0.205, 0.21, 0.225, 0.24]) {
    const exceeded: number[] = [];
    const required = prepareHumanArmContinuousDuration({
      n: 2,
      open: false,
      times: [0, authored],
      free: [[0]],
      bounds: [[[0, travel]]],
      rest,
      back,
    })([[rest[0]!, back[0]!]], (index) => exceeded.push(index));
    assert.deepEqual(exceeded, expected > authored ? [0] : []);
    assert.ok(Math.abs(required - expected) < 1e-12, `${authored} s`);
    const outward = closeHumanArmPaceDuration(required);
    assert.ok(outward > required && outward - required < 1e-12);
  }
});

test("reports a smaller violation after a faster segment without flagging the hold", () => {
  const times = [0, 0.1, 0.2, 0.4, 1.4];
  const points = [[0], [45], [45], [0], [0]];
  const duration = prepareHumanArmContinuousDuration({
    n: times.length,
    open: false,
    times,
    free: [[0]],
    bounds: [[[0, 45]]],
    rest: [[0]],
    back: [[0]],
  });
  const exceeded: number[] = [];
  const minimum = duration([points], (index) => exceeded.push(index));
  assert.deepEqual(exceeded, [0, 2]);
  assert.equal(duration([points]), minimum);
  // The two stops on the plateau isolate two rest-to-rest quintics.
  const fastest = (1.875 * 45) / (0.1 * HUMAN_ARM_COORDINATE_RATES[0]!);
  const hardest = Math.sqrt(
    ((10 / Math.sqrt(3)) * 45) / (0.1 * 0.1 * HUMAN_ARM_COORDINATE_ACCELERATIONS[0]!),
  );
  assert.ok(Math.abs(minimum - 1.4 * Math.max(fastest, hardest)) < 1e-12);
});
