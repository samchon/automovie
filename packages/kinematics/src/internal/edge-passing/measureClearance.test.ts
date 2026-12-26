import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import { measureClearance } from "./measureClearance";

test("a step with no distances leaves the other steps alone and the final look names every body", (): void => {
  const drive: IAutoMovieStaging = createDrive([]);
  const stage: IAutoMovieStaging = { ...drive, bodies: [drive.bodies[0]!, drive.bodies[2]!] };
  withTimed(stage, (timed: ITimed): void => {
    const base: ReturnType<typeof layBase> = layBase(timed);
    assert.ok(base.success);
    assert.equal(timed.steps.length, 2);
    const steps: AutoMovieKinematicsStretchOrder.IStep[] = timed.steps.slice();
    let later: number = 0;
    Object.defineProperty(steps, 1, {
      get(): AutoMovieKinematicsStretchOrder.IStep {
        ++later;
        return timed.steps[1]!;
      },
    });
    const first: ReturnType<typeof measureClearance> = measureClearance({ ...timed, steps }, base.value, 0, null);
    assert.ok(first.success);
    assert.deepEqual(first.value.measured, []);
    const all: ReturnType<typeof measureClearance> = measureClearance(timed, base.value, null, first.value);
    assert.ok(all.success);
    assert.deepEqual(all.value, {
      schedule: timed.schedule,
      pieces: base.value.pieces,
      moving: [
        { body: 0, interval: { start: 0, end: 4 } },
        { body: 1, interval: { start: 0, end: 4 } },
      ],
      later: [], measured: [],
    });
    assert.equal(later, 0);
  });
});
