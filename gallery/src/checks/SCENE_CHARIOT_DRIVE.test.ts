import assert from "node:assert/strict";
import { test } from "vitest";

import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

for (const job of checkSceneTakes.list(["chariot-drive"]))
  test(`the pair keeps station while the driver rides through the halt in ${job.label}`, (): void => {
    const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
    const failure: string | null = sceneChecks.judge(job, result);
    if (failure !== null) assert.fail(failure);
  });
