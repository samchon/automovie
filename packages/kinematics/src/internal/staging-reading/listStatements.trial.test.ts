import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { MAX_CYCLE_PASSES } from "./MAX_CYCLE_PASSES";
import { createReading } from "./createReading";
import { listStatements } from "./listStatements";
import { readDecisions } from "./readDecisions";

test("a newly bounded cycle renews the reading once and charges the provisional pass", () => {
  const staging: IAutoMovieStaging = {
    type: "staging", id: "bounded", bodies: [], clearance: null,
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
    end: { type: "instant", id: "finish" },
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "finish", at: { type: "second", second: 3 } },
      {
        type: "cycle", id: "repeat", from: { type: "instant", id: "start" },
        until: { type: "moment", at: { type: "instant", id: "finish" }, pass: "cut" },
        period: { least: 1, most: 1 },
        members: [{ phase: 0, statements: [{
          type: "instant", id: "mark",
          bounds: [{ after: { type: "edge", statement: "repeat", side: "begin" }, least: 0, most: 0 }],
        }] }],
      },
    ],
  };
  const work = { operations: 0, attempts: 0, renewals: 0, occurrences: 0 };
  let opened = 0;
  const props = { staging, rigs: {} };
  const result = AutoMovieKinematicsStagingReading.read(props, () => ++opened,
    (key, units = 1) => { work[key] += units; });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.deepEqual(result, AutoMovieKinematicsStagingReading.read(props));
  assert.equal(opened, 4 + 6);
  // Four nodes in the shared walk and in each rank walk. One preflight of the mark.
  assert.deepEqual(work, { operations: 13, attempts: 2, renewals: 1, occurrences: 4 });
});

test("nested cycles charge every opened statement and exclude refused products", () => {
  const cycle = (
    id: string,
    count: number,
    child: IAutoMovieStagingStatement,
  ): IAutoMovieStagingStatement => ({
    type: "cycle", id, from: { type: "instant", id: "start" },
    until: { type: "passes", count }, period: { prefers: 1 },
    members: [{ phase: 0, statements: [child] }],
  });
  for (const outer of [2, 4, MAX_CYCLE_PASSES]) {
    const staging: IAutoMovieStaging = {
      type: "staging", id: "test", bodies: [], clearance: null,
      gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
      end: { type: "instant", id: "start" },
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        cycle("outer", outer, cycle("inner", 3, { type: "instant", id: "mark" })),
      ],
    };
    let count = 0;
    let visits = 0;
    const reading = createReading("test", staging, {}, readDecisions([], new Map()), false,
      () => assert.equal(reading.entries.length, count++),
      (kind) => {
        assert.equal(kind, "operations");
        ++visits;
      });
    assert.equal(visits, 4);
    listStatements(reading, staging.statements, ["statements"]);
    // The outer preflight visits both descendants. Each admitted inner preflight visits its mark.
    assert.equal(visits, 6 + (outer === MAX_CYCLE_PASSES ? 0 : outer));
    assert.equal(count, outer === MAX_CYCLE_PASSES ? 2 : 2 + outer * 4);
    assert.equal(reading.entries.length, count);
    assert.equal(reading.report.errors.length, outer === MAX_CYCLE_PASSES ? 1 : 0);
  }
});
