import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IKeptClearance } from "../statement-measuring/IKeptClearance";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { prepareSolidReader } from "../statement-measuring/prepareSolidReader";
import { readSolids } from "../statement-measuring/readSolids";
import { sweepScene } from "../statement-measuring/sweepScene";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { answerPose } from "./answerPose";
import { leaveSaddle } from "./leaveSaddle";
import { pairRows } from "./pairRows";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

function makeRigWithPositions(id: string, xs: readonly number[], across: number | readonly number[] = 0.1): IAutoMovieRig {
  const acrossOf = (index: number): number => typeof across === "number" ? across : across[index]!;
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
          halfExtents: { x: 0.1, y: acrossOf(idx), z: acrossOf(idx) },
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
  /** Half of the height and the depth of what `b` is made of, for all of it or for each link. */
  readonly across?: number | readonly number[];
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

/** The rows of a problem, with the numbers of the pairs that were measured for them and how near each time. */
function watchRows(
  problem: IPoseProblem,
  scene: IMeasuringScene,
  findings: StagedFinding[] = [],
  pruned?: IPoseState.IPrunedPair[],
) {
  const solids = problem.props.solids!;
  const prepared = scene.clearance?.solids === solids ? scene.clearance.reader() : prepareSolidReader(solids);
  const { read, numbers } = prepared;
  assert.ok(read);
  const measured: number[] = [];
  const near: (number | null)[] = [];
  // Distinct numbers name geometry. Recover the first declaration that
  // requested it in this batch, even when another batch used an alias.
  const requested = new Map<number, number>();
  const indexed = numbers.slice();
  for (const [index, key] of numbers.entries())
    Object.defineProperty(indexed, index, { get() {
      if (!requested.has(key)) requested.set(key, index);
      return key;
    } });
  const watched: typeof prepared = {
    ...prepared,
    numbers: indexed,
    read: (places, cutoff, selection) => {
      assert.ok(selection);
      for (const key of selection) {
        assert.ok(requested.has(key));
        measured.push(requested.get(key)!);
      }
      requested.clear();
      near.push(cutoff ?? null);
      return read(places, cutoff, selection);
    },
  };
  const rows = pairRows(problem, { ...scene, clearance: { solids, reader: () => watched } }, findings, pruned);
  if (scene.clearance?.solids !== solids) {
    const separate: StagedFinding[] = [];
    const dropped: IPoseState.IPrunedPair[] | undefined = pruned ? [] : undefined;
    assert.deepEqual(pairRows(problem, scene, separate, dropped), rows);
    assert.deepEqual(separate, findings);
    assert.deepEqual(dropped, pruned);
  }
  return { rows, measured, near };
}

describe("Clearance demand at neighbouring poses", () => {
  test("a changed unselected link is read when the next selection includes it", () => {
    const { problem, scene } = buildScenario({ xsA: [0, 0], xsB: [0.19], least: 0, most: Infinity });
    const solids = problem.props.solids!;
    const recent: IKeptClearance = { last: null };
    const frames = scene.placing.links[0]!.frames;
    const query = (numbers: number[], near: number = 1) => {
      const findings: StagedFinding[] = [];
      const result = readSolids(scene, solids, numbers, near, findings, undefined, undefined, undefined, recent);
      const separate: StagedFinding[] = [];
      assert.deepEqual(result, readSolids(scene, solids, numbers, near, separate));
      assert.deepEqual(findings, separate);
      assert.equal(result.length, numbers.length);
      return result;
    };
    const before = query([0]);
    const first = recent.last;
    assert.ok(first);
    frames[7] = -0.4;
    const repeated = query([0]);
    assert.equal(recent.last, first);
    assert.notEqual(repeated[0]!.change, before[0]!.change);
    const changed = query([1]);
    assert.notEqual(recent.last, first);
    assert.ok(changed[0]!.distance > before[0]!.distance);
    const second = recent.last;
    query([1], 2);
    assert.notEqual(recent.last, second);
    query([0, 1]);
    const both = recent.last;
    query([1, 0]);
    assert.notEqual(recent.last, both);
    frames[7] = 0;
    query([1, 0]);
    const positive = recent.last;
    frames[7] = -0;
    query([1, 0]);
    assert.notEqual(recent.last, positive);
  });

  test("a refused cutoff preserves its findings and clears the previous answer", () => {
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.19], least: 0, most: Infinity });
    const solids = problem.props.solids!;
    const recent: IKeptClearance = { last: null };
    for (const near of [1, -1, -1, 1]) {
      const findings: StagedFinding[] = [];
      const separate: StagedFinding[] = [];
      const result = readSolids(scene, solids, [0], near, findings, undefined, undefined, undefined, recent);
      assert.deepEqual(result, readSolids(scene, solids, [0], near, separate));
      assert.deepEqual(findings, separate);
      assert.deepEqual(findings.map((finding) => finding.segments), near < 0 ? [["near"]] : []);
      assert.equal(recent.last === null, near < 0);
    }
  });

  function nearby(explicit: boolean = false) {
    const { problem: { props } } = buildScenario({ xsA: [2, 0], xsB: [0.19], least: 0.02, most: Infinity });
    const one = props.solids!.pairs[1]!;
    let reads = 0;
    const pair = { ...one.pair, get gap() {
      ++reads;
      return one.pair.gap;
    } };
    const problem = stateProblem({
      ...props,
      part: {
        ...props.part,
        statements: explicit ? props.part.statements : new Int32Array(),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      },
      costs: Float64Array.of(1),
      solids: { ...props.solids!, pairs: [{ ...one, pair, statement: explicit ? one.statement : null }] },
    });
    return { problem, reads: () => reads };
  }

  test("a pulling margin still reads its numeric slope beside the pose", () => {
    const { problem, reads } = nearby();
    const state = readState(problem, problem.props.near, undefined, true);
    const margin = state.rows.flat().find((row) => row.pair === 0);
    assert.ok(margin && margin.lower > 1 && margin.change[0] === 0);
    const before = reads();
    // The slide is tangent to the overlapping faces. Neither direction improves the gap.
    assert.equal(leaveSaddle(problem, state, 1).state, null);
    assert.ok(reads() > before);
  });

  test("only stock unmetered kept distances can supply another pose's rows", () => {
    const { problem } = nearby();
    const keptClearance: IKeptClearance = { last: null };
    const kept = { ...problem, keptClearance };
    const at = problem.props.near;
    const first = readState(kept, at, undefined, true);
    const saved = keptClearance.last;
    assert.ok(saved);
    const again = readState(kept, at, undefined, true);
    assert.equal(keptClearance.last, saved);
    assert.deepEqual(again.rows, first.rows);
    const margin = (state: IPoseState) => state.rows.flat().find((row) => row.pair === 0)!;
    assert.notEqual(margin(again).change, margin(first).change);
    const clearance = problem.ground.clearance!;
    const refusal = new Error("reader refused repeated pose");
    const ground = { ...problem.ground, clearance: { ...clearance, reader: () => { throw refusal; } } };
    assert.throws(() => readState({ ...kept, ground }, at, undefined, true),
      (error: unknown) => error === refusal);
    const unused: IKeptClearance = { last: null };
    const calls: string[] = [];
    const metered: IPoseProblem = { ...problem, keptClearance: unused, work: {
      debit(resource) { calls.push(resource); },
      reserve() { return () => { calls.push("release"); }; },
    } };
    assert.deepEqual(readState(metered, at, undefined, true).rows, first.rows);
    assert.ok(calls.includes("attempts"));
    assert.equal(unused.last, null);
    const explicit = nearby(true).problem;
    readState({ ...explicit, keptClearance: unused }, explicit.props.near, undefined, true);
    assert.equal(unused.last, null);
  });

  test("only unmetered, unrequested shared margins can be omitted", () => {
    const { problem, reads } = nearby();
    const at = problem.props.near;
    const before = reads();
    const slopes = readState(problem, at, undefined, "nonPairSlopes");
    assert.equal(reads(), before);
    const full = readState(problem, at, undefined, true);
    assert.ok(reads() > before);
    assert.deepEqual(slopes.rows, full.rows.map((rank) => rank.filter((row) => row.pair === -1)));
    const calls: string[] = [];
    const metered: IPoseProblem = { ...problem, work: {
      debit(resource, count = 1) { calls.push(`${resource}/${count}`); },
      reserve(bytes) {
        calls.push(`reserve/${bytes}`);
        return () => { calls.push(`release/${bytes}`); };
      },
    } };
    const expected = readState(metered, at, undefined, true);
    const charges = calls.splice(0);
    assert.ok(charges.includes("attempts/1"));
    assert.deepEqual(readState(metered, at, undefined, "nonPairSlopes").rows, expected.rows);
    assert.deepEqual(calls, charges);
    const explicit = nearby(true).problem;
    const requested = readState(explicit, explicit.props.near, undefined, "nonPairSlopes");
    assert.ok(requested.rows.flat().some((row) => row.statement === 2 && row.pair === 0));
    assert.deepEqual(requested.rows, readState(explicit, explicit.props.near, undefined, true).rows);
  });

  test("a replacement reader can refuse a neighbouring pose", () => {
    const { problem } = nearby();
    const clearance = problem.ground.clearance!;
    const refusal = new Error("clearance unavailable");
    const ground = { ...problem.ground, clearance: { ...clearance, reader: () => { throw refusal; } } };
    assert.throws(() => readState({ ...problem, ground }, problem.props.near, undefined, "nonPairSlopes"),
      (error: unknown) => error === refusal);
  });
});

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
        ...kept.map((pair, index) => ({ pair: { ...pair }, statement: null, rank: 200 + index })),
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
      const findings: StagedFinding[] = [];
      const { rows, measured, near: askedNear } = watchRows(query, scene, findings);
      // pairRows widens the kept-pair read cutoff to enclose one full step of any moving body
      // (`reading >= near`). Compare against readSolids with that same cutoff so degenerate
      // parallel faces at exact boundary (`distance === near`) share identical GJK slack.
      const secondNear: number | null | undefined = askedNear[1];
      const keptCutoff: number = typeof secondNear === "number" ? secondNear : near;
      assert.ok(keptCutoff >= near);
      const exact = readSolids(scene, solid, bounded.map((_, index) => index), null, expected);
      const held = readSolids(scene, solid, kept.map((_, index) => bounded.length + index), keptCutoff, expected);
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
      // A pair without a pose is never measured, and equal pairs of one list are measured once.
      assert.deepEqual(measured, {
        "first": [0, 2], "last": [0, 1], "reverse": [0, 1, 2], "signed zero": [0, 1, 2], "boundary": [0, 1, 2],
        "upper only": [0, 1, 2, 3], "missing": [], "invalid": [0, 2, 3], "mixed": [0, 3, 4],
      }[mode]);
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
    const { rows: actual, measured } = watchRows(query, scene, findings);
    assert.deepEqual(findings, []);
    assert.deepEqual(actual.map(({ row, rank }) => [row.pair, row.value, rank]),
      [[0, exact[0]!.distance, 1000], [1, close[0]!.distance, 200]]);
    assert.equal(actual[0]!.row.value, actual[1]!.row.value);
    assert.deepEqual(measured, [0]);
  });

  test("a bounded contact and its kept pair share only an exact directed reading", (): void => {
    for (const [example, expected] of [["same", [0]], ["reversed", [0, 1]], ["missing", []], ["far", [0, 1]]] as const) {
      const { problem, scene } = buildScenario({
        xsA: [0], xsB: [example === "far" ? 5 : 0.2], least: -Infinity, most: 0,
        dropBodyB: example === "missing",
      });
      const base = problem.props.solids!;
      const { pair } = base.pairs[0]!;
      const other = example === "reversed" ? { ...pair, a: pair.b, b: pair.a } : { ...pair };
      const solids = { ...base, pairs: [...base.pairs, { pair: other, statement: null, rank: 200 }] };
      const query = { ...problem, props: { ...problem.props, solids } };
      const findings: StagedFinding[] = [];
      const { rows, measured } = watchRows(query, scene, findings);
      assert.deepEqual(measured, expected, example);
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
    const findings: StagedFinding[] = [];
    const { rows, measured } = watchRows(problem, scene, findings);
    assert.deepEqual(findings, []);
    // Both pairs must reach exact narrowphase in order so every public answer is preserved.
    assert.deepEqual(measured, [0, 1]);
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
    const { rows, measured } = watchRows(problem, scene);
    assert.deepEqual(measured, [0, 1]);
    assert.equal(rows.length, 2);
    assert.ok(Math.abs(rows[1]!.row.value - 2.9) < 1e-6);
  });

  test("retains pairs for violated lower bounds, ties, inside demands, and missing-body diagnostics", (): void => {
    for (const [name, props] of [
      ["violated lower bound", { xsA: [0], xsB: [0.5, 5.0], least: 10, most: Infinity }],
      ["potential nearest tie", { xsA: [0], xsB: [0.5, 0.55], least: 0.0, most: 0.1 }],
      ["inside pair", { xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, pairType: "inside" }],
    ] as const) {
      const { problem, scene } = buildScenario(props);
      assert.deepEqual(watchRows(problem, scene).measured, [0, 1], `${name} must never be skipped`);
    }
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, dropBodyB: true });
    const findings: StagedFinding[] = [];
    watchRows(problem, scene, findings);
    assert.equal(findings.length, 2, "each pair without a pose is told");
  });

  test("search-time pruning skips proven-far non-nearest bounded pairs while answerPose remains bit-identical", (): void => {
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2 });
    const pruned: IPoseState.IPrunedPair[] = [];
    const findings: StagedFinding[] = [];
    const { rows, measured } = watchRows(problem, scene, findings, pruned);
    assert.deepEqual(findings, []);
    assert.deepEqual(measured, [0]);
    assert.equal(rows.length, 1);
    assert.equal(pruned.length, 1);
    assert.deepEqual(pruned[0], { rank: 1000, statement: 2, pair: 1 });

    const exactAnswers = answerPose(problem, readState(problem, problem.props.near, undefined, false), "settled");
    const prunedAnswers = answerPose(problem, readState(problem, problem.props.near, undefined, true), "settled");
    assert.deepEqual(prunedAnswers, exactAnswers);
  });

  function leverProblem() {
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
    return { problem, near, pairs };
  }

  test("a kept gap follows an offset solid through the middle of a turn", () => {
    const { problem, near, pairs } = leverProblem();
    const target = {
      ...TRIAL_ORIGIN,
      position: { x: 10 * AutoMovieGeometryMath.cos(0.3) - 10.5, y: 10 * AutoMovieGeometryMath.sin(0.3), z: 0 },
    };
    const bounded = pairs[0]!;
    const kept = { ...bounded, rank: 200, statement: null };
    for (const angle of [0, 0.3, 0.6]) {
      const pose = { bodies: [
        { ...near.bodies[0]!, values: Float64Array.of(angle * 180 / Math.PI) },
        { ...near.bodies[1]!, root: target },
      ] };
      const distances: number[] = [];
      for (const own of [[bounded], [kept], [bounded, kept]]) {
        const query = stateProblem({
          ...problem.props, near: pose, solids: { ...problem.props.solids!, pairs: own },
        });
        const scene = sweepScene(query.ground, pose, query.props.part.unknowns);
        const findings: StagedFinding[] = [];
        const { rows, measured } = watchRows(query, scene, findings, []);
        assert.deepEqual(findings, []);
        assert.deepEqual(rows.map(({ row }) => row.pair), own.map((_, i) => i));
        if (own.length === 1) assert.deepEqual(measured, [0]);
        distances.push(...rows.map(({ row }) => row.value));
        assert.deepEqual(pairRows(query, scene, []), rows);
      }
      assert.equal(new Set(distances).size, 1);
      // The 10 m arm crosses the target at 0.3 radians. Both ends are clear.
      if (angle === 0.3) assert.ok(distances[0]! < 0);
      else assert.ok(distances[0]! > 2.5 && distances[0]! < 3);
    }
  });

  test("search-time pruning retains 10 m lever arm at 2.9 m and prunes only beyond exact kinematic step bound", (): void => {
    const { problem, near } = leverProblem();
    const scene = sweepScene(problem.ground, near, problem.props.part.unknowns);
    const pruned: IPoseState.IPrunedPair[] = [];
    const { measured } = watchRows(problem, scene, [], pruned);
    // Pair 1 (2.9 m) MUST stay because rotating a 10 m lever by 1 rad can close >10 m;
    // pair 2 (14.8 m) is strictly beyond the kinematic step bound and safely pruned.
    assert.deepEqual(measured, [0, 1]);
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
    const pruned: IPoseState.IPrunedPair[] = [];
    const findings: StagedFinding[] = [];
    const { rows, near: asked } = watchRows(problem, scene, findings, pruned);
    assert.deepEqual(pruned.map(({ pair }) => pair), far);
    if (dropped !== null) return assert.equal(findings.length, 2, "each pair is told once");
    assert.deepEqual(findings, []);
    assert.equal(asked.length, 1);
    // The bound, the slack and a tenth of the tolerance, because nothing moves there.
    if (most === Infinity) assert.ok(Math.abs(asked[0]! - 0.103) < 1e-12, String(asked[0]));
    // The nearest wall is no farther than the balls around it and the block reach, so nothing beyond that can be it.
    else assert.ok(Math.abs(asked[0]! - (0.25 + Math.sqrt(0.03) + Math.sqrt(50.01))) < 1e-7, String(asked[0]));
    assert.deepEqual(rows.map(({ row }) => row.pair), far.length > 0 ? [0] : [0, 1]);
    const near = problem.props.near;
    assert.deepEqual(
      answerPose(problem, readState(problem, near, undefined, true), "settled"),
      answerPose(problem, readState(problem, near, undefined, false), "settled"),
    );
  });

  test.each([4, 8])("a bound on both sides gives no row to %d wide walls that cannot be the nearest", (count): void => {
    // The block at 0.25 m is at most 0.25 m and both radii away. The ball of each wall holds it, so only their faces are far.
    const farthest: number = 0.25 + 2 * Math.sqrt(0.03);
    const walls = Array.from({ length: count }, (_, index) => 2 + index);
    const { problem, scene } = buildScenario({
      xsA: [0], xsB: [0.25, ...walls], least: 0.01, most: 0.02, across: [0.1, ...walls.map((x) => x + 5)],
    });
    const pruned: IPoseState.IPrunedPair[] = [];
    const findings: StagedFinding[] = [];
    const { rows, near: asked } = watchRows(problem, scene, findings, pruned);
    assert.deepEqual(findings, []);
    assert.equal(asked.length, 1);
    assert.ok(Math.abs(asked[0]! - farthest) < 1e-7, String(asked[0]));
    assert.deepEqual(rows.map(({ row }) => row.pair), [0]);
    assert.deepEqual(pruned.map(({ pair }) => pair), walls.map((_, index) => index + 1));
    // The control derives every pair, and both give the same row for the nearest one and the same answers.
    const full = pairRows(problem, scene, []);
    assert.equal(full.length, count + 1);
    assert.deepEqual(full[0], rows[0]);
    const near = problem.props.near;
    assert.deepEqual(
      answerPose(problem, readState(problem, near, undefined, true), "settled"),
      answerPose(problem, readState(problem, near, undefined, false), "settled"),
    );
  });

  test("a wide wall that could still be the nearest one, or that breaks the least value, keeps its row", (): void => {
    for (const [name, xsB, least] of [
      ["within the reach of the nearest pair", [0.25, 0.7], 0.01],
      ["below the least value", [0.25, 2], 2.5],
    ] as const) {
      const { problem, scene } = buildScenario({ xsA: [0], xsB, least, most: Math.max(0.02, least), across: [0.1, 5] });
      const pruned: IPoseState.IPrunedPair[] = [];
      const { rows } = watchRows(problem, scene, [], pruned);
      assert.deepEqual([rows.map(({ row }) => row.pair), pruned], [[0, 1], []], name);
      assert.deepEqual(rows, pairRows(problem, scene, []), name);
    }
  });

  test("a kept pair takes the reading of a bounded one beside a wall that was only proven far", (): void => {
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.2, 2], least: 0.01, most: 0.02, across: [0.1, 5] });
    const base = problem.props.solids!;
    const kept = { ...base.pairs[0]!, pair: { ...base.pairs[0]!.pair }, statement: null, rank: 200 };
    const query = { ...problem, props: { ...problem.props, solids: { ...base, pairs: [...base.pairs, kept] } } };
    const { rows, measured } = watchRows(query, scene, [], []);
    assert.deepEqual(rows.map(({ row }) => row.pair), [0, 2]);
    assert.equal(rows[1]!.row.value, rows[0]!.row.value);
    assert.deepEqual(measured, [0, 1]);
  });

  test("search-time pruning handles one-sided bounds, retains ties/violations/inside/missing, and pre-filters distant kept pairs", (): void => {
    // 1. One-sided upper bound (least = -Infinity, most = 0): far non-nearest pair pruned, answerPose matches.
    const upperOnly = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: -Infinity, most: 0 });
    const prunedUpper: IPoseState.IPrunedPair[] = [];
    assert.deepEqual(watchRows(upperOnly.problem, upperOnly.scene, [], prunedUpper).measured, [0]);
    assert.deepEqual(prunedUpper, [{ rank: 1000, statement: 2, pair: 1 }]);
    assert.deepEqual(
      answerPose(upperOnly.problem, readState(upperOnly.problem, upperOnly.problem.props.near, undefined, true), "settled"),
      answerPose(upperOnly.problem, readState(upperOnly.problem, upperOnly.problem.props.near, undefined, false), "settled"),
    );

    // 2. One-sided lower bound (least = 0.1, most = Infinity) with fixed bodies: ALL pairs pruned, answerPose still emits both in order.
    const lowerOnly = buildScenario({ xsA: [0], xsB: [2.0, 5.0], least: 0.1, most: Infinity });
    const prunedLower: IPoseState.IPrunedPair[] = [];
    assert.deepEqual(watchRows(lowerOnly.problem, lowerOnly.scene, [], prunedLower).measured, []);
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
      const pruned: IPoseState.IPrunedPair[] = [];
      const findings: StagedFinding[] = [];
      const { measured } = watchRows(scenario.problem, scenario.scene, findings, pruned);
      assert.deepEqual(pruned, [], `${label} must record 0 pruned pairs`);
      if (label === "missing body") assert.equal(findings.length, 2);
      else assert.deepEqual(measured, [0, 1], `${label} must never be pruned`);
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
    const { rows: rowsKept, measured: measuredKept } = watchRows(keptProblem, base.scene, [], []);
    assert.deepEqual(measuredKept, [0], "a distant kept pair at 25 m must never be measured");
    assert.equal(rowsKept.length, 1);
    assert.equal(rowsKept[0]!.row.pair, 0);
  });

  test.each([
    ["both", undefined, [true, true]],
    ["the first", "a", [true, false]],
    ["the second", "b", [false, true]],
    ["neither", "none", null],
  ] as const)("a solid meeting that changes %s side gives slopes only in the unknowns of that side", (_, moves, moving): void => {
    // Two boxes on slides along x overlap by 0.05 m, so each slide alone could part them.
    const slider = (id: string, x: number): IAutoMovieRig => ({
      ...createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "arm", mass: null, solids: [{
            kind: "box", id: "end", material: "surface", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
            transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        },
      ],
      joints: [{
        id: "rail", parent: "base", child: "arm", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "s", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0 }] },
      }],
    });
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "one-side",
      end: atMoment("end"),
      bodies: [
        placeBody("a", slider("a", 0), { place: TRIAL_ORIGIN }, true),
        placeBody("b", slider("b", 0.15), { place: TRIAL_ORIGIN }, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "meeting", id: "touch", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] },
          law: { type: "solid", ...(moves && { moves }) },
        },
      ],
    });
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: timed.staging.bodies.map(({ rig }) => rig) }).value;
    const near = { bodies: [0, 1].map((body) => ({ body, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null })) };
    const problem = stateProblem({
      staging: timed.staging,
      part: {
        statements: new Int32Array(0),
        unknowns: [0, 1].map((body) => ({ body, root: false, coordinates: Int32Array.of(0) })),
        after: new Int32Array(0),
      },
      second: 0, side: "right", seconds: timed.schedule.seconds, near,
      costs: Float64Array.of(1, 1), habits: new Int32Array(0), guess: null,
      kept: [], ways: [], rolled: [], tied: [], tracks: [], moved: [],
      solids: {
        bodies: prepared.bodies, first: prepared.first, slack: 0.0025,
        pairs: [{ pair: { type: "apart", a: prepared.first[0]! + 1, b: prepared.first[1]! + 1, gap: 0 }, statement: 2, rank: 1000 }],
      },
      bases: null, masses: [], reach: null, rates: null, rounds: 1,
    });
    const rows = pairRows(problem, sweepScene(problem.ground, near, problem.props.part.unknowns), []);
    if (moving === null) return assert.deepEqual(rows, []);
    assert.equal(rows.length, 1);
    const { row } = rows[0]!;
    assert.ok(Math.abs(row.value + 0.05) < 1e-9, String(row.value));
    assert.deepEqual(Array.from(row.change, (slope) => slope !== 0), moving);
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
