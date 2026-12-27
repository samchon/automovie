import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { boundPieces } from "./boundPieces";
import { clockWay } from "./clockWay";

test("a clock over one statement knows which moments its bounds put before, on and behind it", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("early", 1), momentAt("from", 2), momentAt("also", 2), momentAt("to", 4),
      // Nobody says whether it comes before the end of the way.
      { type: "instant", id: "loose", bounds: [{ after: atMoment("from"), least: 1, most: 9 }] },
      momentAt("end", 20),
      baseOf("moves", "body", spanOf(atMoment("from"), atMoment("to")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("from"), place: TRIAL_ORIGIN }] },
      }),
    ],
  });
  const way: number = staging.statements.findIndex(({ statement }) => statement.type === "base");
  const { seconds } = clockWay(staging, way);
  const on = (id: string): number => seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;
  assert.deepEqual(
    ["begin", "early", "from", "also", "to", "loose", "end"].map(on),
    [-1, -1, 0, 0, 1, 2, 2],
  );
  const { from, to } = staging.statements[way]!;
  for (const share of [0, 0.5, 1]) {
    const reversed = clockWay({
      ...staging,
      moments: [...staging.moments, { ...staging.moments[from]!, second: null, between: { from: to, to: from, share } }],
    }, way);
    assert.deepEqual(reversed.seconds.slice(0, -1), seconds);
    assert.equal(reversed.seconds.at(-1), share === 0 ? 1 : share === 1 ? 0 : 2);
  }
});

test("an exact key wins over a later key at the edge of the time tolerance", () => {
  for (const begin of [0, 1]) {
    const result = boundPieces({
      statement: 17,
      curve: {
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.001, 0.01),
        coefficients: Float64Array.of(0, 0, 6e7, -4e10, 20, 0, 0, 0),
      },
      begin, moments: Int32Array.of(0, 1, 2, 3),
      seconds: Float64Array.of(begin, begin + 0.001, begin + 0.001, begin + 0.01),
      tolerance: 0.001,
      limit: { type: "limit", body: "arm", part: "flex", field: "speed", limit: { value: 100, unit: "deg/s" } },
    });
    assert.deepEqual(result.map(({ bound }) => [bound.from, bound.to]), [[0, 2]]);
    assert.ok(Math.abs(result[0]!.bound.least - 0.3) < 1e-12);
  }
});
