import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { createDrive } from "../test/trial/createDrive";
import { timeStaging } from "../test/trial/timeStaging";
import type { IOutside } from "./IOutside";
import { forcesDuring } from "./forcesDuring";
import { forcesOfPhases } from "./forcesOfPhases";

test("only overlapping forces are visited in the phases they reach", () => {
  const { schedule } = timeStaging(createDrive([]));
  for (const count of [32, 64]) {
    let reads = 0;
    const phases = Array.from({ length: count }, (_, i) => ({
      ...schedule.phases[0]!, interval: { start: i, end: i + 1 },
    }));
    phases.splice(1, 0, { ...phases[0]!, interval: { start: 1, end: 1 } });
    const push = (body: number, statement: number, start: number, end: number): IOutside.IForce => ({
      get body() { ++reads; return body; },
      statement, force: standCurve("place", [statement, 0, 0], { start, end }), moment: null,
    });
    const outside: IOutside = {
      bodies: [2],
      influences: { forces: [push(1, 5, 2, 3), push(1, 4, 0.5, 2.5), push(0, 8, 0, 1)], pushes: [] },
      loads: [{ of: "wind", forces: Array.from({ length: count }, (_, i) => push(1, 10 + i, i, i + 1)) }],
    };
    const actual = forcesOfPhases({ schedule: { ...schedule, phases } }, outside);
    assert.ok(reads > 0 && reads < 5 * count, String(reads));
    assert.equal(actual.length, 2 * count);
    assert.deepEqual(actual[4]!.applied.map(({ statement }) => statement), [5, 4, 12]);
    assert.deepEqual(actual, phases.flatMap(({ interval }, phase) =>
      interval.start === interval.end ? [] : [1, 2].map((body) => ({
        phase, bodies: Int32Array.of(body), applied: forcesDuring(outside, [body], interval),
      }))));
  }
});
