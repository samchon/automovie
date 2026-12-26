import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { readSolids } from "../statement-measuring/readSolids";
import { sweepScene } from "../statement-measuring/sweepScene";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPoseState } from "./IPoseState";
import { answerPose } from "./answerPose";
import { pairRows } from "./pairRows";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

function makeRigWithPositions(id: string, xs: readonly number[], across: number = 0.1): IAutoMovieRig {
  const first = createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...first,
    links: xs.map((x, idx) => ({
      id: `link-${idx}`,
      mass: null,
      solids: [
        {
          kind: "box" as const,
          id: `box-${idx}`,
          material: "surface",
          halfExtents: { x: 0.1, y: across, z: across },
          transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    })),
    joints: xs.slice(1).map((_, idx) => ({
      id: `j-${idx}`,
      parent: "link-0",
      child: `link-${idx + 1}`,
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes" as const,
        axes: [{ id: "s", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -0.1, most: 0.1 }, rest: 0 }],
      },
    })),
  };
}

function buildScenario(props: {
  readonly xsA: readonly number[];
  readonly xsB: readonly number[];
  readonly least: number;
  readonly most: number;
  readonly pairType?: "apart" | "inside";
  readonly dropBodyB?: boolean;
  /** Half of the height and the depth of what `b` is made of. */
  readonly across?: number;
}) {
  const rigA = makeRigWithPositions("a", props.xsA);
  const rigB = makeRigWithPositions("b", props.xsB, props.across);
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "pair-rows-proof",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }, true),
      placeBody("b", rigB, { place: TRIAL_ORIGIN }, true),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 1),
      {
        type: "goal",
        id: "gap",
        when: { type: "moment", at: atMoment("begin") },
        aim: {
          type: "measure",
          measure:
            props.pairType === "inside"
              ? {
                  type: "inside" as const,
                  group: { bodies: ["a"] },
                  volume: { bodies: ["b"] },
                }
              : {
                  type: "clearance" as const,
                  a: { bodies: ["a"] },
                  b: { bodies: ["b"] },
                },
          within: {
            ...(props.least > -Infinity ? { least: props.least } : {}),
            ...(props.most < Infinity ? { most: props.most } : {}),
          },
          tolerance: 0.005,
        },
      },
    ],
  };
  const timed = timeStaging(staging);
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: timed.staging.bodies.map(({ rig }) => rig),
  }).value;
  const pairs: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [];
  for (let i: number = 0; i < props.xsA.length; ++i) {
    for (let j: number = 0; j < props.xsB.length; ++j) {
      pairs.push({
        pair: {
          type: props.pairType ?? "apart",
          a: prepared.first[0]! + i,
          b: prepared.first[1]! + j,
          gap: 0,
        },
        statement: 2,
        rank: 1000,
      });
    }
  }
  const near = {
    bodies: [
      { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(Math.max(0, props.xsA.length - 1)), velocity: null, rates: null },
      ...(props.dropBodyB
        ? []
        : [{ body: 1, root: TRIAL_ORIGIN, values: new Float64Array(Math.max(0, props.xsB.length - 1)), velocity: null, rates: null }]),
    ],
  };
  const problem = stateProblem({
    staging: timed.staging,
    part: {
      statements: Int32Array.of(2),
      unknowns: [{ body: 0, root: false, coordinates: new Int32Array(0) }],
      after: new Int32Array(0),
    },
    second: 0,
    side: "right",
    seconds: timed.schedule.seconds,
    near,
    costs: new Float64Array(0),
    habits: new Int32Array(0),
    guess: null,
    kept: [],
    ways: [],
    rolled: [],
    tied: [],
    tracks: [],
    moved: [],
    solids: { bodies: prepared.bodies, first: prepared.first, pairs, slack: 0.0025 },
    bases: null,
    masses: [],
    reach: null,
    rates: null,
    rounds: 1,
  });
  const scene = sweepScene(problem.ground, near, problem.props.part.unknowns);
  return { problem, scene };
}

describe("pairRows bounded-statement ordering and soundness", (): void => {
  test.each(["first", "last", "reverse", "signed zero", "boundary", "upper only", "missing", "invalid", "mixed"] as const)(
    "ordered kept rows use only matching complete derivatives from a partial bounded request, %s",
    (mode) => {
      const { problem } = buildScenario({
        xsA: [0], xsB: [mode === "boundary" ? 2.2 : 0.2, 0.201, 0.202],
        least: -Infinity, most: 0, dropBodyB: mode === "missing",
      });
      const base = problem.props.solids!;
      const [a, b, c] = base.pairs;
      const bounded = mode === "upper only" ? [a!, b!] : [a!];
      const match = mode === "reverse"
        ? { ...a!.pair, a: a!.pair.b, b: a!.pair.a }
        : mode === "signed zero" ? { ...a!.pair, gap: -0 } : a!.pair;
      const invalid = { ...b!.pair, b: base.bodies.links.length };
      const kept = mode === "invalid" ? [match, invalid, b!.pair, invalid]
        : mode === "mixed" ? [{ ...b!.pair, a: -1 }, match, invalid, b!.pair, invalid]
        : mode === "last" ? [b!.pair, match] : mode === "upper only" ? [b!.pair, c!.pair] : [match, b!.pair];
      const pairs = [
        ...bounded,
        ...kept.map((pair, index) => ({ pair, statement: null, rank: 200 + index })),
      ];
      const solid = { ...base, pairs, slack: mode === "boundary" ? 1 : base.slack };
      const query = stateProblem({
        ...problem.props, solids: solid,
        part: { ...problem.props.part, unknowns: [{ body: 0, root: true, coordinates: new Int32Array() }] },
        costs: new Float64Array(6).fill(1),
      });
      const scene = sweepScene(query.ground, query.props.near, query.props.part.unknowns);
      const expected: StagedFinding[] = [];
      const near = solid.slack + query.bodies[0]!.reach;
      const exact = readSolids(scene, solid, bounded.map((_, index) => index), null, expected);
      const held = readSolids(scene, solid, kept.map((_, index) => bounded.length + index), near, expected);
      const findings: StagedFinding[] = [];
      const requests: number[] = [];
      const rows = pairRows(query, scene, findings, (pose, groups, indices, cutoff, errors, skipped) => {
        requests.push(...indices);
        return readSolids(pose, groups, indices, cutoff, errors, skipped);
      });
      assert.deepEqual(findings, expected);
      if (mode === "missing") assert.deepEqual(findings.map(({ segments }) => segments.at(-1)), [0, 1, 2]);
      if (mode === "invalid") assert.deepEqual(findings.map(({ segments }) => segments[1]), [1, 3]);
      if (mode === "mixed") assert.deepEqual(findings.map(({ segments }) => segments),
        [["solids", "pairs", 1], ["pairs", 1, "b"], ["pairs", 3, "b"]]);
      if (mode === "boundary") assert.equal(exact[0]!.distance, near);
      const all = [...exact, ...held];
      assert.deepEqual(rows.map(({ row, rank }) => [row.pair, row.value, rank]),
        all.map(({ pair, distance }) => [pair, distance, pairs[pair]!.rank]));
      for (const [index, gap] of all.entries()) {
        const { row } = rows[index]!;
        const expectedChange = gap.change.slice(0, -1).map((value, column) =>
          value * query.freedoms[column]!.scale / row.tolerance);
        assert.deepEqual(row.change, expectedChange);
        assert.equal(row.drift, gap.drifts ? gap.change.at(-1)! / row.tolerance : null);
      }
      // In either order the kept list needs one new pair. The intervening goal
      // cannot donate a missing upper-only derivative or a reversed witness.
      const skipped = mode === "first" || mode === "invalid" ? 1 : mode === "last" || mode === "mixed" ? 2 : -1;
      assert.deepEqual(requests, pairs.map((_, index) => index).filter((index) => index !== skipped));
    },
  );

  test.each([0, -0, -0.001])("complete directed batches keep the same witness under a declared gap of %d", (gap) => {
    const { problem } = buildScenario({ xsA: [0], xsB: [0.2], least: -Infinity, most: 0 });
    const base = problem.props.solids!;
    const pair = { ...base.pairs[0]!.pair, gap };
    const solid = { ...base, pairs: [...base.pairs, { pair, statement: null, rank: 200 }] };
    const query = stateProblem({
      ...problem.props, solids: solid,
      part: { ...problem.props.part, unknowns: [{ body: 0, root: true, coordinates: new Int32Array() }] },
      costs: new Float64Array(6).fill(1),
    });
    const scene = sweepScene(query.ground, query.props.near, query.props.part.unknowns);
    const findings: StagedFinding[] = [];
    const exact = readSolids(scene, solid, [0], null, findings);
    const close = readSolids(scene, solid, [1], solid.slack + query.bodies[0]!.reach, findings);
    assert.deepEqual(close, exact.map((entry) => ({ ...entry, pair: 1 })));
    const work: number[] = [];
    const actual = pairRows(query, scene, findings, (pose, groups, indices, cutoff, errors) => {
      work.push(...indices);
      return readSolids(pose, groups, indices, cutoff, errors);
    });
    assert.deepEqual(findings, []);
    assert.deepEqual(actual.map(({ row, rank }) => [row.pair, row.value, rank]),
      [[0, exact[0]!.distance, 1000], [1, close[0]!.distance, 200]]);
    assert.equal(actual[0]!.row.value, actual[1]!.row.value);
    assert.deepEqual(work, [0], JSON.stringify({ negativeZero: Object.is(gap, -0), gap, work }));
  });

  test("a bounded contact and its kept pair share only an exact directed reading", (): void => {
    for (const example of ["same", "reversed", "missing", "inexact", "far"] as const) {
      const { problem, scene } = buildScenario({
        xsA: [0], xsB: [example === "far" ? 5 : 0.2], least: -Infinity, most: 0,
        dropBodyB: example === "missing",
      });
      const base = problem.props.solids!;
      const { pair } = base.pairs[0]!;
      const other = example === "reversed" ? { ...pair, a: pair.b, b: pair.a } : pair;
      const solids = { ...base, pairs: [...base.pairs, { pair: other, statement: null, rank: 200 }] };
      const query = { ...problem, props: { ...problem.props, solids } };
      const findings: StagedFinding[] = [];
      const reads: number[] = [];
      const rows = pairRows(query, scene, findings, (place, groups, numbers, near, issues) => {
        reads.push(...numbers);
        const result = readSolids(place, groups, numbers, near, issues);
        return example === "inexact" && near === null
          ? result.map((entry) => ({ ...entry, exact: false }))
          : result;
      });
      assert.deepEqual(reads, example === "same" ? [0] : [0, 1], example);
      if (example === "missing") {
        assert.deepEqual(findings.map(({ segments }) => segments.at(-1)), [0, 1]);
        assert.deepEqual(rows, []);
      } else {
        assert.deepEqual(findings, []);
        if (example === "far") continue;
        assert.deepEqual(rows.map(({ rank, row }) => [rank, row.pair]), [[1000, 0], [200, 1]]);
        assert.equal(rows[0]!.row.value, rows[1]!.row.value);
        assert.equal(rows[0]!.row.upper, (0 - rows[0]!.row.value) / rows[0]!.row.tolerance);
        assert.equal(rows[1]!.row.upper, Infinity);
        const goal = rows[0]!.row;
        const kept = rows[1]!.row;
        assert.ok(goal.directUpper !== undefined && goal.directUpper > goal.upper);
        assert.equal(goal.value + goal.directUpper * goal.tolerance, kept.value + kept.lower * kept.tolerance);
      }
    }
  });

  test("preserves all bounded pairs and ordered public answers without dropping far pairs", (): void => {
    // Link A0 at x=0, Link B0 at x=0.5 (distance=0.3 m), Link B1 at x=5.0 (distance=4.8 m).
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2 });
    const queried: number[] = [];
    const findings: StagedFinding[] = [];
    const rows = pairRows(problem, scene, findings, (sc, sol, nums, near, f) => {
      queried.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(findings, []);
    // Both pair 0 and pair 1 must reach exact narrowphase in order so every public answer is preserved.
    assert.deepEqual(queried, [0, 1]);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]!.row.pair, 0);
    assert.equal(rows[1]!.row.pair, 1);
    assert.ok(Math.abs(rows[0]!.row.value - 0.3) < 1e-6);
    assert.ok(Math.abs(rows[1]!.row.value - 4.8) < 1e-6);

    const state = readState(problem, problem.props.near);
    const answers = answerPose(problem, state, "settled");
    const gapAnswers = answers.filter(({ statement }) => statement === 2);
    assert.equal(gapAnswers.length, 2);
    assert.equal(gapAnswers[0]!.outcome.type, "nearest");
    assert.equal(gapAnswers[1]!.outcome.type, "met");
  });

  test("never prunes a 10 m solid lever offset on a rotating rig with small joint-origin reach", (): void => {
    // Solid is offset 10 m along +x from the link origin, while the rig's joint origin reach is 0.
    // A 0.3 rad rotation can sweep the solid by ~3 m, closing a 2.9 m linearized gap.
    const rigA: IAutoMovieRig = {
      ...createBlockRig({ id: "lever", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "arm",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "tip",
              material: "surface",
              halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
              transform: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
      joints: [
        {
          id: "hinge",
          parent: "base",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
          },
        },
      ],
    };
    const rigB = makeRigWithPositions("target", [10.5, 13.1]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "lever-offset-proof",
      end: atMoment("end"),
      bodies: [
        placeBody("lever", rigA, { place: TRIAL_ORIGIN }, true),
        placeBody("target", rigB, { place: TRIAL_ORIGIN }, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "goal",
          id: "gap",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["lever"] }, b: { bodies: ["target"] } },
            within: { least: 0.1, most: 0.2 },
            tolerance: 0.005,
          },
        },
      ],
    };
    const timed = timeStaging(staging);
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timed.staging.bodies.map(({ rig }) => rig),
    }).value;
    const pairs: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [
      { pair: { type: "apart", a: prepared.first[0]! + 1, b: prepared.first[1]!, gap: 0 }, statement: 2, rank: 1000 },
      { pair: { type: "apart", a: prepared.first[0]! + 1, b: prepared.first[1]! + 1, gap: 0 }, statement: 2, rank: 1000 },
    ];
    const near = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null },
        { body: 1, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null },
      ],
    };
    const problem = stateProblem({
      staging: timed.staging,
      part: {
        statements: Int32Array.of(2),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        after: new Int32Array(0),
      },
      second: 0,
      side: "right",
      seconds: timed.schedule.seconds,
      near,
      costs: Float64Array.of(1),
      habits: new Int32Array(0),
      guess: null,
      kept: [],
      ways: [],
      rolled: [],
      tied: [],
      tracks: [],
      moved: [],
      solids: { bodies: prepared.bodies, first: prepared.first, pairs, slack: 0.0025 },
      bases: null,
      masses: [],
      reach: null,
      rates: null,
      rounds: 1,
    });
    const scene = sweepScene(problem.ground, near, problem.props.part.unknowns);
    const queried: number[] = [];
    const rows = pairRows(problem, scene, [], (sc, sol, nums, n, f) => {
      queried.push(...nums);
      return readSolids(sc, sol, nums, n, f);
    });
    assert.deepEqual(queried, [0, 1]);
    assert.equal(rows.length, 2);
    assert.ok(Math.abs(rows[1]!.row.value - 2.9) < 1e-6);
  });

  test("retains pairs for violated lower bounds, ties, inside demands, and missing-body diagnostics", (): void => {
    const condA = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 10, most: Infinity });
    const queriedA: number[] = [];
    pairRows(condA.problem, condA.scene, [], (sc, sol, nums, near, f) => {
      queriedA.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedA, [0, 1], "violated lower bound must never be skipped");

    const condB = buildScenario({ xsA: [0], xsB: [0.5, 0.55], least: 0.0, most: 0.1 });
    const queriedB: number[] = [];
    pairRows(condB.problem, condB.scene, [], (sc, sol, nums, near, f) => {
      queriedB.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedB, [0, 1], "potential nearest tie must never be skipped");

    const condInside = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, pairType: "inside" });
    const queriedInside: number[] = [];
    pairRows(condInside.problem, condInside.scene, [], (sc, sol, nums, near, f) => {
      queriedInside.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedInside, [0, 1], "inside pairs must never be skipped");

    const condMissing = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, dropBodyB: true });
    const queriedMissing: number[] = [];
    const missingFindings: StagedFinding[] = [];
    pairRows(condMissing.problem, condMissing.scene, missingFindings, (sc, sol, nums, near, f) => {
      queriedMissing.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedMissing, [0, 1], "missing-body pairs must never be skipped");
    assert.equal(missingFindings.length, 2);
  });

  test("search-time pruning skips proven-far non-nearest bounded pairs while answerPose remains bit-identical", (): void => {
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2 });
    const queried: number[] = [];
    const pruned: IPoseState.IPrunedPair[] = [];
    const findings: StagedFinding[] = [];
    const rows = pairRows(
      problem,
      scene,
      findings,
      (sc, sol, nums, near, f) => {
        queried.push(...nums);
        return readSolids(sc, sol, nums, near, f);
      },
      pruned,
    );
    assert.deepEqual(findings, []);
    assert.deepEqual(queried, [0]);
    assert.equal(rows.length, 1);
    assert.equal(pruned.length, 1);
    assert.deepEqual(pruned[0], { rank: 1000, statement: 2, pair: 1 });

    const exactAnswers = answerPose(problem, readState(problem, problem.props.near, undefined, false), "settled");
    const prunedAnswers = answerPose(problem, readState(problem, problem.props.near, undefined, true), "settled");
    assert.deepEqual(prunedAnswers, exactAnswers);
  });

  test("search-time pruning retains 10 m lever arm at 2.9 m and prunes only beyond exact kinematic step bound", (): void => {
    const rigA: IAutoMovieRig = {
      ...createBlockRig({ id: "lever", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "arm",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "tip",
              material: "surface",
              halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
              transform: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
      joints: [
        {
          id: "hinge",
          parent: "base",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
          },
        },
      ],
    };
    // B0 at x=10.5 (d=0.3 m), B1 at x=13.1 (d=2.9 m, within 10 m lever step bound), B2 at x=25.0 (d=14.8 m, safely beyond).
    const rigB = makeRigWithPositions("target", [10.5, 13.1, 25.0]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "lever-pruning-proof",
      end: atMoment("end"),
      bodies: [
        placeBody("lever", rigA, { place: TRIAL_ORIGIN }, true),
        placeBody("target", rigB, { place: TRIAL_ORIGIN }, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "goal",
          id: "gap",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["lever"] }, b: { bodies: ["target"] } },
            within: { least: 0.1, most: 0.2 },
            tolerance: 0.005,
          },
        },
      ],
    };
    const timed = timeStaging(staging);
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timed.staging.bodies.map(({ rig }) => rig),
    }).value;
    const pairs: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [0, 1, 2].map((j) => ({
      pair: { type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[1]! + j, gap: 0 },
      statement: 2,
      rank: 1000,
    }));
    const near = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null },
        { body: 1, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0), velocity: null, rates: null },
      ],
    };
    const problem = stateProblem({
      staging: timed.staging,
      part: {
        statements: Int32Array.of(2),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        after: new Int32Array(0),
      },
      second: 0,
      side: "right",
      seconds: timed.schedule.seconds,
      near,
      costs: Float64Array.of(1),
      habits: new Int32Array(0),
      guess: null,
      kept: [],
      ways: [],
      rolled: [],
      tied: [],
      tracks: [],
      moved: [],
      solids: { bodies: prepared.bodies, first: prepared.first, pairs, slack: 0.0025 },
      bases: null,
      masses: [],
      reach: null,
      rates: null,
      rounds: 1,
    });
    const scene = sweepScene(problem.ground, near, problem.props.part.unknowns);
    const queried: number[] = [];
    const pruned: IPoseState.IPrunedPair[] = [];
    pairRows(
      problem,
      scene,
      [],
      (sc, sol, nums, n, f) => {
        queried.push(...nums);
        return readSolids(sc, sol, nums, n, f);
      },
      pruned,
    );
    // Pair 1 (2.9 m) MUST stay because rotating a 10 m lever by 1 rad can close >10 m;
    // pair 2 (14.8 m) is strictly beyond the kinematic step bound and safely pruned.
    assert.deepEqual(queried, [0, 1]);
    assert.deepEqual(pruned, [{ rank: 1000, statement: 2, pair: 2 }]);
    const exactAnswers = answerPose(problem, readState(problem, near, undefined, false), "settled");
    const prunedAnswers = answerPose(problem, readState(problem, near, undefined, true), "settled");
    assert.deepEqual(prunedAnswers, exactAnswers);
  });

  // The balls of walls that are 10 m high hold the block, so only their faces tell that the second one stands 1.8 m away.
  test.each([
    ["a lower bound alone", Infinity, null, [1]],
    ["a bound on both sides", 0.2, null, []],
    ["a body without a pose", Infinity, "dropped", []],
  ] as const)("a wide wall beyond the bound of a step is only proven far with %s", (_name, most, dropped, far): void => {
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.25, 2], least: 0.1, most, across: 5, dropBodyB: dropped !== null });
    const asked: (number | null)[] = [];
    const pruned: IPoseState.IPrunedPair[] = [];
    const findings: StagedFinding[] = [];
    const rows = pairRows(problem, scene, findings, (sc, sol, nums, near, f) => {
      asked.push(near);
      return readSolids(sc, sol, nums, near, f);
    }, pruned);
    assert.deepEqual(pruned.map(({ pair }) => pair), far);
    if (dropped !== null) return assert.equal(findings.length, 2, "each pair is told once");
    assert.deepEqual(findings, []);
    assert.equal(asked.length, 1);
    // The bound, the slack and a tenth of the tolerance, because nothing moves there.
    if (most === Infinity) assert.ok(Math.abs(asked[0]! - 0.103) < 1e-12, String(asked[0]));
    else assert.equal(asked[0], null);
    assert.deepEqual(rows.map(({ row }) => row.pair), far.length > 0 ? [0] : [0, 1]);
    const near = problem.props.near;
    assert.deepEqual(
      answerPose(problem, readState(problem, near, undefined, true), "settled"),
      answerPose(problem, readState(problem, near, undefined, false), "settled"),
    );
  });

  test("search-time pruning handles one-sided bounds, retains ties/violations/inside/missing, and pre-filters distant kept pairs", (): void => {
    // 1. One-sided upper bound (least = -Infinity, most = 0): far non-nearest pair pruned, answerPose matches.
    const upperOnly = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: -Infinity, most: 0 });
    const queriedUpper: number[] = [];
    const prunedUpper: IPoseState.IPrunedPair[] = [];
    pairRows(
      upperOnly.problem,
      upperOnly.scene,
      [],
      (sc, sol, nums, n, f) => {
        queriedUpper.push(...nums);
        return readSolids(sc, sol, nums, n, f);
      },
      prunedUpper,
    );
    assert.deepEqual(queriedUpper, [0]);
    assert.deepEqual(prunedUpper, [{ rank: 1000, statement: 2, pair: 1 }]);
    assert.deepEqual(
      answerPose(upperOnly.problem, readState(upperOnly.problem, upperOnly.problem.props.near, undefined, true), "settled"),
      answerPose(upperOnly.problem, readState(upperOnly.problem, upperOnly.problem.props.near, undefined, false), "settled"),
    );

    // 2. One-sided lower bound (least = 0.1, most = Infinity) with fixed bodies: ALL pairs pruned, answerPose still emits both in order.
    const lowerOnly = buildScenario({ xsA: [0], xsB: [2.0, 5.0], least: 0.1, most: Infinity });
    const queriedLower: number[] = [];
    const prunedLower: IPoseState.IPrunedPair[] = [];
    pairRows(
      lowerOnly.problem,
      lowerOnly.scene,
      [],
      (sc, sol, nums, n, f) => {
        queriedLower.push(...nums);
        return readSolids(sc, sol, nums, n, f);
      },
      prunedLower,
    );
    assert.deepEqual(queriedLower, []);
    assert.equal(prunedLower.length, 2);
    assert.deepEqual(
      answerPose(lowerOnly.problem, readState(lowerOnly.problem, lowerOnly.problem.props.near, undefined, true), "settled"),
      answerPose(lowerOnly.problem, readState(lowerOnly.problem, lowerOnly.problem.props.near, undefined, false), "settled"),
    );

    // 3. Adversarial retentions even under search-time pruning.
    for (const [label, opts] of [
      ["violated lower bound", { xsA: [0], xsB: [0.5, 5.0], least: 10, most: Infinity }],
      ["near tie", { xsA: [0], xsB: [0.5, 0.55], least: 0.0, most: 0.1 }],
      ["inside pair", { xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, pairType: "inside" as const }],
      ["missing body", { xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, dropBodyB: true }],
    ] as const) {
      const scenario = buildScenario(opts);
      const queried: number[] = [];
      const pruned: IPoseState.IPrunedPair[] = [];
      const findings: StagedFinding[] = [];
      pairRows(
        scenario.problem,
        scenario.scene,
        findings,
        (sc, sol, nums, n, f) => {
          queried.push(...nums);
          return readSolids(sc, sol, nums, n, f);
        },
        pruned,
      );
      assert.deepEqual(queried, [0, 1], `${label} must never be pruned`);
      assert.deepEqual(pruned, [], `${label} must record 0 pruned pairs`);
      if (opts.dropBodyB) assert.equal(findings.length, 2);
    }

    // 4. Kept pair pre-filtering skips distant apart pairs before readSolids while preserving close pairs.
    const base = buildScenario({ xsA: [0], xsB: [0.5, 25.0], least: 0.1, most: 0.2 });
    const keptOnlySolids = {
      ...base.problem.props.solids!,
      pairs: base.problem.props.solids!.pairs.map((one) => ({ ...one, statement: null })),
    };
    const keptProblem = {
      ...base.problem,
      props: { ...base.problem.props, solids: keptOnlySolids },
    };
    const queriedKept: number[] = [];
    const prunedKept: IPoseState.IPrunedPair[] = [];
    const rowsKept = pairRows(
      keptProblem,
      base.scene,
      [],
      (sc, sol, nums, n, f) => {
        queriedKept.push(...nums);
        return readSolids(sc, sol, nums, n, f);
      },
      prunedKept,
    );
    assert.deepEqual(queriedKept, [0], "distant kept pair at 25 m must be pre-filtered before readSolids");
    assert.equal(rowsKept.length, 1);
    assert.equal(rowsKept[0]!.row.pair, 0);
  });

  test("clamps kept solid slack against active bounded most on the same link pair, skips non-bounded goals, and preserves uncapped kept slack", (): void => {
    const scenario = buildScenario({ xsA: [0], xsB: [0.5, 0.8], least: -Infinity, most: 0 });
    const baseSolids = scenario.problem.props.solids!;
    const slack: number = 0.0005;
    const boundedPair = baseSolids.pairs[0]!;
    const uncappedPair = baseSolids.pairs[1]!;
    // Pair 0: bounded goal statement (most = 0, tolerance = 0.001) on (a, b0).
    // Pair 1: kept solid meeting (gap = 0) on the SAME (a, b0) pair -> must clamp least inside (0, 0.1 * tol] with matching tight tolerance.
    // Pair 2: kept solid meeting (gap = 0) on uncapped (a, b1) pair -> must keep least = 0 + slack.
    // Pair 3: another goal statement NOT in `problem.statements` -> must NEVER leak into `kept`.
    const extraGoalIndex: number = scenario.problem.props.staging.statements.length;
    const stagingWithExtraGoal = {
      ...scenario.problem.props.staging,
      statements: [
        ...scenario.problem.props.staging.statements,
        scenario.problem.props.staging.statements[2]!,
      ],
    };
    const mixedSolids = {
      ...baseSolids,
      slack,
      pairs: [
        boundedPair,
        { pair: { ...boundedPair.pair, gap: 0 }, statement: null, rank: 200 },
        { pair: { ...uncappedPair.pair, gap: 0 }, statement: null, rank: 200 },
        { pair: { ...uncappedPair.pair, gap: 0 }, statement: extraGoalIndex, rank: 1000 },
      ],
    };
    const mixedProblem = {
      ...scenario.problem,
      props: {
        ...scenario.problem.props,
        staging: stagingWithExtraGoal,
        solids: mixedSolids,
      },
    };
    const rows = pairRows(mixedProblem, scenario.scene, []);
    const cappedKept = rows.find(({ row }) => row.pair === 1)!;
    const uncappedKept = rows.find(({ row }) => row.pair === 2)!;
    const leakedGoal = rows.find(({ row }) => row.pair === 3);
    assert.ok(cappedKept !== undefined && uncappedKept !== undefined);
    assert.equal(leakedGoal, undefined, "non-bounded goal statement pair must never leak into kept rows");
    // lower = (least - value) / tolerance => least = value + lower * tolerance.
    const cappedLeast: number = cappedKept.row.value + cappedKept.row.lower * cappedKept.row.tolerance;
    const uncappedLeast: number = uncappedKept.row.value + uncappedKept.row.lower * uncappedKept.row.tolerance;
    const boundedRow = rows.find(({ row }) => row.pair === 0)!;
    const boundedTol: number = boundedRow.row.tolerance;
    assert.ok(
      cappedLeast > 0 && cappedLeast <= 0.1 * boundedTol + 1e-12,
      `capped kept pair least must stay strictly above 0 and within MET * boundedTol, got ${cappedLeast}`,
    );
    assert.equal(
      cappedKept.row.tolerance,
      uncappedKept.row.tolerance,
      "capped kept row must preserve the staging distance tolerance scale",
    );
    assert.ok(Math.abs(uncappedLeast - slack) < 1e-12, `uncapped kept pair least must remain +slack (${slack}), got ${uncappedLeast}`);
  });
});
