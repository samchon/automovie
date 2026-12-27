import { nclose } from "@automovie/config";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieResolvedBody,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILegAsked } from "./ILegAsked";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";
import { playSteps } from "./playSteps";

interface IProgress {
  readonly first: number;
  readonly count: number;
  readonly calls: readonly ITimed[];
}

/** Drive alone, or hand the moving carrier's top frame to another body halfway through. */
function trace(replace: boolean): IProgress {
  const half: IAutoMovieInstantNamed = atMoment("half");
  const drive: IAutoMovieStaging = createDrive(replace ? [{
    type: "replace", id: "handoff", at: half, ends: ["cart"],
    begins: [{ body: "replacement", at: onBody("cart", "top") }],
  }] : []);
  const box: IAutoMovieStagingBody = drive.bodies[2]!;
  const stage: IAutoMovieStaging = {
    ...drive,
    bodies: [
      drive.bodies[0]!, box,
      ...(replace ? [{ id: "replacement", fixed: true, rig: box.rig }] : []),
    ],
    statements: drive.statements.map((one: IAutoMovieStagingStatement): IAutoMovieStagingStatement =>
      replace && one.type === "path" ? { ...one, during: spanOf(atMoment("begin"), half) } : one,
    ),
  };
  return withTimed(stage, (timed: ITimed): IProgress => {
    let reads: number = 0;
    const steps: AutoMovieKinematicsStretchOrder.IStep[] = timed.steps.slice();
    for (const [index, step] of timed.steps.entries())
      Object.defineProperty(steps, index, { get(): AutoMovieKinematicsStretchOrder.IStep { ++reads; return step; } });
    const calls: ITimed[] = [];
    let first: number = 0;
    const result: ReturnType<typeof playSteps> = playSteps({ ...timed, steps }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null, {
      open(): IOpenedLeg {
        reads = 0;
        return { moment: 0, bodies: new Set(stage.bodies.keys()), state: null, finished: null, loose: [] };
      },
      ends({ timed: at, done }: ILegAsked.IProgress): number {
        if (!calls.length) first = reads;
        assert.equal(done.size, calls.length);
        calls.push(at);
        return at.schedule.seconds[1]!;
      },
    });
    assert.equal(result.type, "played");
    assert.deepEqual(result.checked.violations, []);
    assert.equal(calls.length, steps.length + 1);
    if (replace) {
      const start: IAutoMovieResolvedBody.IStart = calls.at(-1)!.staging.bodies.at(-1)!.start!;
      assert.ok(nclose(start.place.position.z, 4, stage.tolerance.distance));
      assert.ok(nclose(start.place.position.y, 0.1, stage.tolerance.distance));
    }
    return { first, count: steps.length, calls };
  });
}

test("a requested leg visits steps once before its first progress report", (): void => {
  for (const replace of [false, true]) {
    const { first, count }: IProgress = trace(replace);
    assert.equal(first, count);
  }
});

test("a leg reuses its clock between steps and exposes each new start", (): void => {
  const plain: IProgress = trace(false);
  const handoff: IProgress = trace(true);
  assert.equal(new Set(plain.calls).size, 1);
  assert.equal(new Set(handoff.calls).size, 2);
  assert.notEqual(handoff.calls.at(-2), handoff.calls.at(-1));
});
