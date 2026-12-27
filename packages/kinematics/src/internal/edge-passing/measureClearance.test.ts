import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { tellMeasured } from "../statement-measuring/tellMeasured";
import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import { measureClearance } from "./measureClearance";

test.each([true, false])("a repeated distance keeps findings with its measured pairs on success %s", (success): void => {
  withTimed({ ...createDrive([]), clearance: { margin: 0.01 } }, (timed): void => {
    const base = layBase(timed);
    assert.ok(base.success);
    const error = tellMeasured(3, "missing", "A gap", "The gap is unknown.", "State the gap.");
    const warnings: IPasses.IFinding[] = [1, 2].map((i) => ({
      ...error, severity: "warning", reason: `The clearance of link ${i} was assumed.`,
    }));
    let calls = 0;
    const measureClearances: IPasses["measureClearances"] = (unit, props) => {
      ++calls;
      assert.equal(props.last, null);
      const { value } = timed.passes.measureClearances(unit, props);
      assert.ok(value.length > 0);
      return success ? { success, value, warnings } : { success, value, errors: [error], warnings };
    };
    const input = { ...timed, passes: { ...timed.passes, measureClearances } };
    const first = measureClearance(input, base.value, null, null);
    assert.equal(first.success, success);
    if (!first.success) assert.deepEqual(first.errors, [error]);
    assert.deepEqual(first.warnings, warnings);
    const again = measureClearance(input, base.value, null, first.value);
    assert.equal(again.value, first.value);
    assert.deepEqual(again, first);
    assert.equal(calls, 1);
    const moved = measureClearance(input, { pieces: [...base.value.pieces] }, null, first.value);
    assert.deepEqual(moved, first);
    assert.equal(calls, 2);
    const changed = {
      ...input,
      staging: {
        ...input.staging,
        staging: {
          ...input.staging.staging,
          tolerance: {
            ...input.staging.staging.tolerance,
            time: input.staging.staging.tolerance.time / 2,
          },
        },
      },
    };
    const edited = measureClearance(changed, base.value, null, first.value);
    assert.equal(calls, 3);
    assert.deepEqual(edited, measureClearance(changed, base.value, null, null));
    assert.equal(calls, 4);
    assert.deepEqual(measureClearance(input, base.value, null, edited.value), first);
    assert.equal(calls, 5);
  });
});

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
