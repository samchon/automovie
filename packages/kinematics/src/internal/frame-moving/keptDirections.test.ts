import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { keptDirections } from "./keptDirections";

test("directions between two frames read each distinct kept pose once", (): void => {
  const first = { type: "kept" as const, at: atMoment("begin") };
  const next = { type: "kept" as const, at: atMoment("middle") };
  const all = { x: first, y: first, z: first, turnX: first, turnY: first, turnZ: first };
  const split = { ...all, y: next, turnX: next, turnZ: next };
  const results = [];
  for (const [hold, missing, bound, expected] of [
    [{}, false, 0, [0, 0, 0, 0, 0, 0]],
    [{ x: first }, false, 1, [2, 0, 0, 0, 0, 0]],
    [all, false, 1, [2, 2, 3, 0, 90, 0]],
    [split, false, 2, [2, 5, 3, 0, 90, 0]],
    [split, true, 1, null],
  ] as const) {
    const { staging, reads, schedule, passes } = timeStaging({
      ...TRIAL_SETTING, id: "hold", end: atMoment("end"),
      bodies: [placeBody("carrier", createReachRig("carrier", ["y", "x"], 0.5, 0))],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        { type: "relation", id: "pin", during: spanOf(atMoment("middle")), meet: "frames",
          a: TRIAL_WORLD, b: onBody("carrier", "tip"), hold },
      ],
    });
    const relation = staging.statements.findIndex(({ statement }) => statement.type === "relation");
    const moments = [...new Set(reads.statements[relation]!.values.map(({ moment }) => moment))];
    const kept = moments.reverse().flatMap((moment) => {
      const early = schedule.seconds[moment] === 0;
      if (missing && !early) return [];
      const position = early ? { x: 1, y: 2, z: 3 } : { x: 4, y: 5, z: 6 };
      return [{ moment, pose: { bodies: [{
        body: 0, root: { ...TRIAL_ORIGIN, position }, values: Float64Array.of(early ? 90 : -90, 0),
        rates: null, velocity: null,
      }] } }];
    });
    const work = { sweeps: 0, placements: 0 };
    const answer = acceptStaged(keptDirections({
      staging, reads, relation, kept,
      passes: {
        sweepTree: (props) => { ++work.sweeps; return passes.sweepTree(props); },
        placeFrames: (props) => { ++work.placements; return passes.placeFrames(props); },
      },
    }));
    if (expected === null) assert.equal(answer, null);
    else {
      assert.ok(answer !== null);
      for (const [index, wanted] of expected.entries())
        near(answer[index]!, wanted, 1e-9, "direction " + index);
    }
    results.push({ bound, ...work });
  }
  assert.ok(results.every(({ sweeps, placements, bound }) =>
    sweeps <= bound && placements <= bound), JSON.stringify(results));
});
