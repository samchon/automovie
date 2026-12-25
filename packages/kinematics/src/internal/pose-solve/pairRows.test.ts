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
import { pairRows } from "./pairRows";
import { stateProblem } from "./stateProblem";

function makeRigWithPositions(id: string, xs: readonly number[]): IAutoMovieRig {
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
          halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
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
}) {
  const rigA = makeRigWithPositions("a", props.xsA);
  const rigB = makeRigWithPositions("b", props.xsB);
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
          within: { least: props.least, most: props.most },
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

describe("pairRows hierarchical 3-condition narrowphase pruning", (): void => {
  test("skips proven-far non-nearest pairs while preserving exact nearest row and parity", (): void => {
    // Link A0 at x=0, Link B0 at x=0.5 (distance=0.3 m), Link B1 at x=5.0 (distance=4.8 m).
    const { problem, scene } = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2 });
    const queried: number[] = [];
    const findings: StagedFinding[] = [];
    const rows = pairRows(problem, scene, findings, (sc, sol, nums, near, f) => {
      queried.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(findings, []);
    // Only pair 0 (x=0 vs x=0.5) must reach exact narrowphase; pair 1 (x=0 vs x=5.0) is proven skippable.
    assert.deepEqual(queried, [0]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]!.row.pair, 0);
    assert.ok(Math.abs(rows[0]!.row.value - 0.3) < 1e-6);
  });

  test("retains pairs when condition (a) lower-bound fails, (b) nearest tie occurs, or (c) inside/missing diagnostic applies", (): void => {
    // (a) fails: B1 at x=5.0 is non-nearest (LB > minUB), but `least = 10` is NOT satisfied by B1!
    const condA = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 10, most: Infinity });
    const queriedA: number[] = [];
    pairRows(condA.problem, condA.scene, [], (sc, sol, nums, near, f) => {
      queriedA.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedA, [0, 1], "violated lower bound must never be skipped");

    // (b) fails: B0 at x=0.5 and B1 at x=0.55 overlap in sphere bounds (LB <= minUB) -> both kept for exact tie/order.
    const condB = buildScenario({ xsA: [0], xsB: [0.5, 0.55], least: 0.0, most: 0.1 });
    const queriedB: number[] = [];
    pairRows(condB.problem, condB.scene, [], (sc, sol, nums, near, f) => {
      queriedB.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedB, [0, 1], "potential nearest tie must never be skipped");

    // (c) fails (inside): inside pairs are never skipped by exterior sphere bounds.
    const condInside = buildScenario({ xsA: [0], xsB: [0.5, 5.0], least: 0.1, most: 0.2, pairType: "inside" });
    const queriedInside: number[] = [];
    pairRows(condInside.problem, condInside.scene, [], (sc, sol, nums, near, f) => {
      queriedInside.push(...nums);
      return readSolids(sc, sol, nums, near, f);
    });
    assert.deepEqual(queriedInside, [0, 1], "inside pairs must never be skipped");

    // (c) fails (missing body): missing pose must reach readSolids and emit findings for every pair.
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
});
