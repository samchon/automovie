import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingBase,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingPhasePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { expandPhasePose } from "./expandPhasePose";

function makeGroup(phasePose: IAutoMovieStagingPhasePose, label?: string): IAutoMovieStagingGroup {
  return {
    type: "group",
    id: "act",
    ...(label !== undefined ? { label } : {}),
    phasePose,
    statements: [
      { type: "group", id: "way", ...(label !== undefined ? { label } : {}), statements: [] },
    ],
  };
}

describe("expandPhasePose", (): void => {
  test("expands repeated beats with first/cycle/last/settle into exact numeric instants and a cuttable lowered base", (): void => {
    const spec: IAutoMovieStagingPhasePose = {
      body: "walker",
      from: "begin",
      end: "end",
      into: "way",
      support: { type: "body", body: "deck", frame: "top" },
      duration: 2.2,
      travel: 1.25,
      chains: [
        { upper: "left-thigh", bend: "left-shank", end: "left-foot", pole: { x: 0, y: 0, z: 1 }, sites: ["left-sole"] },
      ],
      repeat: {
        count: 3,
        first: {
          weight: 1,
          advance: 0.5,
          keys: [
            { name: "lift", phase: 0.4, root: { progress: 0.2 } },
            { name: "plant", phase: 1, root: { progress: 0.5 } },
          ],
        },
        cycle: [
          {
            weight: 1,
            advance: 1,
            keys: [
              { name: "lift", phase: 0.5, root: { progress: 0.5 } },
              { name: "plant", phase: 1, root: { progress: 1 } },
            ],
          },
        ],
        last: [
          {
            weight: 1,
            advance: 0.5,
            keys: [{ name: "plant", phase: 1, root: { progress: 0.5 } }],
          },
        ],
      },
      settle: {
        weight: 0.4,
        advance: 0,
        keys: [{ name: "settled", phase: 1, root: { progress: 0 } }],
      },
    };
    const report = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expanded = expandPhasePose(makeGroup(spec, "Walk"), spec, report, ["statements", 0]);
    assert.deepEqual(report.errors, []);
    assert.equal(expanded.phasePose, undefined);

    const instants = expanded.statements.filter(
      (s): s is IAutoMovieStagingInstant => s.type === "instant",
    );
    assert.deepEqual(
      instants.map((i) => i.id),
      ["lift1", "plant1", "lift2", "plant2", "plant3", "settled", "end"],
    );
    // Total weight = 1 + 1 + 1 + 0.4 = 3.4; beat 1 duration = 2.2 / 3.4.
    const beatDur: number = 2.2 * (1 / 3.4);
    assert.ok(Math.abs((instants[0]!.bounds![0]!.least as number) - beatDur * 0.4) < 1e-12);
    assert.ok(Math.abs((instants[1]!.bounds![0]!.least as number) - beatDur * 0.6) < 1e-12);
    assert.deepEqual(instants[0]!.bounds![0]!.after, { type: "instant", id: "@Walk/begin" });
    assert.deepEqual(instants[6]!.bounds![0]!.after, { type: "instant", id: "@Walk/settled" });
    assert.equal(instants[6]!.bounds![0]!.least, 0);

    const way = expanded.statements.find(
      (s): s is IAutoMovieStagingGroup => s.type === "group" && s.id === "way",
    );
    assert.ok(way !== undefined);
    const lowered = way.statements[0] as IAutoMovieStagingBase;
    assert.equal(lowered.type, "base");
    assert.equal(lowered.id, "phasePose");
    assert.deepEqual(lowered.during, {
      type: "interval",
      from: { type: "instant", id: "@Walk/../begin" },
      to: { type: "instant", id: "@Walk/../end" },
    });
    assert.ok(lowered.phasePose !== undefined);
    assert.equal(lowered.phasePose.writesRoot, true);
    assert.deepEqual(lowered.phasePose.support, { type: "body", body: "deck", frame: "top" });
    // Total advance = 0.5 + 1 + 0.5 = 2.0 -> advanceUnit = 1.25 / 2 = 0.625.
    assert.equal(lowered.phasePose.keys.length, 6);
    assert.equal(lowered.phasePose.keys[0]!.stationStart, 0);
    assert.ok(Math.abs((lowered.phasePose.keys[2]!.stationStart as number) - 0.5 * 0.625) < 1e-12);
    assert.ok(Math.abs((lowered.phasePose.keys[4]!.stationStart as number) - 1.5 * 0.625) < 1e-12);
  });

  test("omits numeric suffix for a single beat without settle and builds symbolic ratios for symbolic duration and travel", (): void => {
    const spec: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "way",
      duration: { type: "sum", terms: [{ value: 1 }, { value: 0.5 }] },
      travel: { type: "sum", terms: [{ value: 0.8 }] },
      repeat: {
        count: 1,
        cycle: [
          {
            weight: 1,
            advance: 1,
            keys: [
              { name: "mid", phase: 0.5, channels: [{ of: "elbow", axis: "flexion", value: 45 }] },
              { name: "done", phase: 1, channels: [{ of: "elbow", axis: "flexion", value: 0 }] },
            ],
          },
        ],
      },
    };
    const report = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expanded = expandPhasePose(makeGroup(spec), spec, report, ["statements", 0]);
    assert.deepEqual(report.errors, []);

    const instants = expanded.statements.filter(
      (s): s is IAutoMovieStagingInstant => s.type === "instant",
    );
    assert.deepEqual(instants.map((i) => i.id), ["mid", "done", "end"]);
    assert.equal(typeof instants[0]!.bounds![0]!.least, "object");

    const way = expanded.statements.find(
      (s): s is IAutoMovieStagingGroup => s.type === "group" && s.id === "way",
    )!;
    const lowered = way.statements[0] as IAutoMovieStagingBase;
    assert.equal(lowered.phasePose!.writesRoot, false);
    assert.equal(typeof lowered.phasePose!.keys[0]!.beatDuration, "object");
    assert.equal(typeof lowered.phasePose!.keys[0]!.advanceUnit, "object");
  });

  test("reports ordered static errors for invalid specs without emitting partial expansion", (): void => {
    const badSpec: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "missing-group",
      duration: -1,
      chains: [{ upper: "u", bend: "b", end: "e", pole: { x: 0, y: 0, z: 1 }, sites: [] as unknown as readonly [string, ...string[]] }],
      repeat: { count: 0, cycle: [] as unknown as readonly [IAutoMovieStagingPhasePose.IBeat, ...IAutoMovieStagingPhasePose.IBeat[]] },
    };
    const report = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const group: IAutoMovieStagingGroup = {
      type: "group",
      id: "bad",
      phasePose: badSpec,
      statements: [],
    };
    const expanded = expandPhasePose(group, badSpec, report, ["statements", 0]);
    assert.deepEqual(expanded.statements, []);
    assert.deepEqual(
      report.errors.map(({ kind, segments }) => [kind, segments]),
      [
        ["reference", ["statements", 0, "into"]],
        ["range", ["statements", 0, "repeat", "count"]],
        ["range", ["statements", 0, "duration"]],
        ["missing", ["statements", 0, "repeat", "cycle"]],
        ["missing", ["statements", 0, "chains", 0, "sites"]],
      ],
    );

    // Beat key phase order and final-phase=1 checks.
    const badPhaseSpec: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1,
      repeat: {
        count: 1,
        cycle: [
          {
            weight: 1,
            keys: [
              { name: "a", phase: 0.6 },
              { name: "b", phase: 0.5 },
            ],
          },
        ],
      },
    };
    const report2 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expanded2 = expandPhasePose(makeGroup(badPhaseSpec), badPhaseSpec, report2, ["statements", 1]);
    assert.equal(expanded2.statements.length, 1);
    assert.deepEqual(
      report2.errors.map(({ kind, segments }) => [kind, segments]),
      [
        ["range", ["statements", 1, "repeat", "cycle", 0, "keys", 1, "phase"]],
        ["range", ["statements", 1, "repeat", "cycle", 0, "keys", 1, "phase"]],
      ],
    );

    // Non-positive weight, negative advance, non-integer repeat count, and zero total advance with travel.
    const badBeatSpec: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1,
      repeat: {
        count: 1,
        cycle: [
          {
            weight: 0,
            advance: -0.5,
            keys: [{ name: "a", phase: 1 }],
          },
        ],
      },
    };
    const report3 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    expandPhasePose(makeGroup(badBeatSpec), badBeatSpec, report3, ["statements", 2]);
    assert.deepEqual(
      report3.errors.map(({ kind, segments }) => [kind, segments]),
      [
        ["range", ["statements", 2, "repeat", "cycle", 0, "weight"]],
        ["range", ["statements", 2, "repeat", "cycle", 0, "advance"]],
      ],
    );

    const fractionalCount: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1,
      repeat: { count: 1.5, cycle: [{ weight: 1, keys: [{ name: "a", phase: 1 }] }] },
    };
    const report4 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    expandPhasePose(makeGroup(fractionalCount), fractionalCount, report4, ["statements", 3]);
    assert.deepEqual(
      report4.errors.map(({ kind, segments }) => [kind, segments]),
      [["range", ["statements", 3, "repeat", "count"]]],
    );

    const zeroAdvanceTravel: IAutoMovieStagingPhasePose = {
      body: "actor",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1,
      travel: 2.0,
      repeat: { count: 1, cycle: [{ weight: 1, advance: 0, keys: [{ name: "a", phase: 1 }] }] },
    };
    const report5 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expanded5 = expandPhasePose(makeGroup(zeroAdvanceTravel), zeroAdvanceTravel, report5, ["statements", 4]);
    assert.deepEqual(report5.errors, []);
    const way5 = expanded5.statements.find(
      (s): s is IAutoMovieStagingGroup => s.type === "group" && s.id === "way",
    )!;
    const lowered5 = way5.statements[0] as IAutoMovieStagingBase;
    assert.equal(lowered5.phasePose!.keys[0]!.advanceUnit, 0);
  });

  test("accumulates numeric and symbolic per-beat elevation, passes through pelvisRollLimitDeg/blendIn/blendOut/aims, and validates bounds", (): void => {
    const stairSpec: IAutoMovieStagingPhasePose = {
      body: "walker",
      from: "begin",
      end: "end",
      into: "way",
      duration: 2.0,
      travel: 0.9,
      pelvisRollLimitDeg: 10,
      blendIn: 0.15,
      blendOut: 0.2,
      repeat: {
        count: 3,
        cycle: [
          {
            weight: 1,
            advance: 1,
            elevation: 0.18,
            keys: [
              {
                name: "lift",
                phase: 0.5,
                root: { progress: 0.5 },
                aims: [{ link: "upper-arm", target: { x: 0, y: 1.8, z: 2.5 }, weight: 0.8 }],
              },
              { name: "land", phase: 1, root: { progress: 1 } },
            ],
          },
        ],
      },
      settle: {
        weight: 0.5,
        advance: 0,
        elevation: 0,
        keys: [{ name: "settled", phase: 1, root: { progress: 0 } }],
      },
    };
    const report = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expanded = expandPhasePose(makeGroup(stairSpec), stairSpec, report, ["statements", 0]);
    assert.deepEqual(report.errors, []);

    const way = expanded.statements.find(
      (s): s is IAutoMovieStagingGroup => s.type === "group" && s.id === "way",
    )!;
    const lowered = (way.statements[0] as IAutoMovieStagingBase).phasePose!;
    assert.equal(lowered.pelvisRollLimitDeg, 10);
    assert.equal(lowered.blendIn, 0.15);
    assert.equal(lowered.blendOut, 0.2);
    // Beat 0: start 0 (omitted), delta 0.18; Beat 1: start 0.18; Beat 2: start 0.36; Settle: start 0.54, delta omitted.
    assert.equal(lowered.keys[0]!.elevationStart, undefined);
    assert.equal(lowered.keys[0]!.elevationDelta, 0.18);
    assert.equal(lowered.keys[0]!.aims?.length, 1);
    assert.equal(lowered.keys[0]!.aims![0]!.link, "upper-arm");
    assert.ok(Math.abs((lowered.keys[2]!.elevationStart as number) - 0.18) < 1e-12);
    assert.ok(Math.abs((lowered.keys[4]!.elevationStart as number) - 0.36) < 1e-12);
    assert.ok(Math.abs((lowered.keys[6]!.elevationStart as number) - 0.54) < 1e-12);
    assert.equal(lowered.keys[6]!.elevationDelta, undefined);

    // Symbolic per-beat elevation builds sum expressions across beats.
    const symElev: IAutoMovieStagingPhasePose = {
      body: "walker",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1.0,
      repeat: {
        count: 2,
        cycle: [
          {
            weight: 1,
            elevation: { type: "sum", terms: [{ value: 0.15 }] },
            keys: [{ name: "step", phase: 1, root: { progress: 1 } }],
          },
        ],
      },
    };
    const reportSym = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    const expandedSym = expandPhasePose(makeGroup(symElev), symElev, reportSym, ["statements", 0]);
    assert.deepEqual(reportSym.errors, []);
    const loweredSym = ((expandedSym.statements.find(
      (s): s is IAutoMovieStagingGroup => s.type === "group" && s.id === "way",
    )!.statements[0] as IAutoMovieStagingBase).phasePose)!;
    assert.equal(loweredSym.keys[0]!.elevationStart, undefined);
    assert.equal(typeof loweredSym.keys[0]!.elevationDelta, "object");
    assert.equal(typeof loweredSym.keys[1]!.elevationStart, "object");

    // Negative pelvisRollLimitDeg/blendIn/blendOut and out-of-range aim weight emit ordered static range findings.
    const invalidOpts: IAutoMovieStagingPhasePose = {
      body: "walker",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1.0,
      pelvisRollLimitDeg: -5,
      blendIn: -0.1,
      blendOut: -0.2,
      repeat: {
        count: 1,
        cycle: [{ weight: 1, keys: [{ name: "a", phase: 1 }] }],
      },
    };
    const reportBad1 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    expandPhasePose(makeGroup(invalidOpts), invalidOpts, reportBad1, ["statements", 0]);
    assert.deepEqual(
      reportBad1.errors.map(({ kind, segments }) => [kind, segments]),
      [
        ["range", ["statements", 0, "pelvisRollLimitDeg"]],
        ["range", ["statements", 0, "blendIn"]],
        ["range", ["statements", 0, "blendOut"]],
      ],
    );

    const invalidAimWeight: IAutoMovieStagingPhasePose = {
      body: "walker",
      from: "begin",
      end: "end",
      into: "way",
      duration: 1.0,
      repeat: {
        count: 1,
        cycle: [
          {
            weight: 1,
            keys: [
              {
                name: "a",
                phase: 1,
                aims: [{ link: "upper-arm", target: { x: 0, y: 1, z: 1 }, weight: 1.5 }],
              },
            ],
          },
        ],
      },
    };
    const reportBad2 = AutoMovieGeometryRigReadingOperations.openReport("expandPhasePose");
    expandPhasePose(makeGroup(invalidAimWeight), invalidAimWeight, reportBad2, ["statements", 0]);
    assert.deepEqual(
      reportBad2.errors.map(({ kind, segments }) => [kind, segments]),
      [["range", ["statements", 0, "repeat", "cycle", 0, "keys", 0, "aims", 0, "weight"]]],
    );
  });
});
