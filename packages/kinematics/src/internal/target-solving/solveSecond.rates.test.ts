import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { recallPoses } from "./recallPoses";
import { solveSecond } from "./solveSecond";

test("independent tangents share a play and reopen only the changed velocity", () => {
  for (const count of [4, 8]) {
    const hinges = Array.from({ length: count }, (_, i) => `hinge${i}`);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "rates", end: atMoment("end"),
      bodies: [placeBody("arm", createRowRig("arm", hinges), {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...hinges.map((of) => goalOnValue({
          id: `hold-${of}`, at: atMoment("end"), body: "arm", of, axis: "turn", value: 0, spread: 0,
        })),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const calls: number[] = [];
    const findings: IPasses.IFinding[] = [];
    const passes: IPasses = {
      ...timed.passes,
      ...recallPoses({
        solvePose: (unit, props) => {
          assert.equal(unit, "arrival/arm");
          assert.equal(props.rounds, 0);
          calls.push(props.part.unknowns[0]!.coordinates[0]!);
          return timed.passes.solvePose(unit, props);
        },
      }),
      tell: (finding) => { findings.push(finding); },
    };
    const read = (axis: number, fixed: number | null, angle = 0) => {
      const values = new Float64Array(count);
      values[axis] = angle;
      const rates = Float64Array.from(hinges, (_, i) => i + 1);
      const original = { values: values.slice(), rates: rates.slice() };
      const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === `hold-${hinges[axis]}`);
      const request: Parameters<typeof solveSecond>[1] = {
        unit: "arrival", second: 1, rated: "left", pieces, solved: [], stated: () => true,
        needed: [statement], open: [{ body: 0, root: false, coordinates: Int32Array.of(axis) }],
        rates: () => fixed === null ? null : [fixed, fixed],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values, rates,
          velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      };
      const result = solveSecond({ ...timed, passes }, request);
      assert.deepEqual({ values, rates }, original);
      assert.deepEqual(result, solveSecond(timed, request));
      assert.deepEqual(findings, []);
      const knot = acceptStaged(result);
      const body = knot.pose.bodies[0]!;
      assert.deepEqual(body.values, original.values);
      for (const [i, rate] of original.rates.entries())
        near(body.rates![i]!, i === axis ? fixed ?? rate : rate, 1e-9, hinges[i]!);
      assert.equal(knot.parts.length, 1);
      const part = knot.parts[0]!;
      assert.deepEqual(part.limits, []);
      assert.deepEqual(part.answers.map((one) => one.statement), [statement]);
      const { outcome } = part.answers[0]!;
      if (angle === 0) {
        assert.equal(part.stopped, "settled");
        assert.equal(outcome.type, "met");
        assert.deepEqual(part.freeRates, fixed === null ? Int32Array.of(0) : undefined);
      } else {
        assert.equal(part.stopped, "rounds");
        assert.equal(outcome.type, "undecided");
        assert.equal(outcome.termination, "exhausted");
      }
    };
    const axes = [...hinges.keys()];
    const changed = count / 2;
    for (const axis of axes) read(axis, null);
    assert.deepEqual(calls.splice(0), axes);
    for (const axis of axes) read(axis, null);
    assert.deepEqual(calls, []);
    for (const fixed of [0, -0, -6, null]) {
      for (const axis of [...axes].reverse()) read(axis, axis === changed ? fixed : null);
      assert.deepEqual(calls.splice(0), [changed]);
      read(changed, fixed);
      assert.deepEqual(calls, []);
    }
    // An unfinished position cannot supply an answer to another rate request.
    read(changed, null, 4);
    read(changed, null, 4);
    assert.deepEqual(calls, [changed, changed]);
  }
});
