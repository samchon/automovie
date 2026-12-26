import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMeasuringScene } from "./IMeasuringScene";
import { prepareGround } from "./prepareGround";
import { readSolids } from "./readSolids";
import { sweepScene } from "./sweepScene";

function makeSolidLinksRig(id: string, xs: readonly number[]): IAutoMovieRig {
  const base = createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...base,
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
        axes: [
          {
            id: "s",
            motion: "slide" as const,
            direction: { x: 1, y: 0, z: 0 },
            range: { least: -1, most: 1 },
            rest: 0,
          },
        ],
      },
    })),
  };
}

describe("readSolids zero-alloc and upper-only nearest-pair deferral", (): void => {
  test("computes Jacobians only for the single declaration-order nearest pair of an upper-only goal while preserving all distances and ties", (): void => {
    // 2 links on body A (x = 0, -1) x 4 links on body B (x = 1.0, 0.5, 0.5, 2.0) = 8 directed pairs.
    // Nearest distance is 0.3 m (0.5 - 0.1 - 0.1), tied between pair (A0, B1) [index 1] and (A0, B2) [index 2].
    // Declaration-order tie-break MUST select index 1 and skip moveFrameColumns for all other 7 pairs.
    const rigA = makeSolidLinksRig("a", [0, -1]);
    const rigB = makeSolidLinksRig("b", [1.0, 0.5, 0.5, 2.0]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "upper-only-solids",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: TRIAL_ORIGIN }, false),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "goal",
          id: "upperGoal",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b"] } },
            within: { most: 0.05 },
            tolerance: 0.005,
          },
        },
        {
          type: "goal",
          id: "lowerGoal",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b"] } },
            within: { least: 0.1, most: 0.5 },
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
    for (let i: number = 0; i < 2; ++i) {
      for (let j: number = 0; j < 4; ++j) {
        pairs.push({
          pair: { type: "apart", a: prepared.first[0]! + i, b: prepared.first[1]! + j, gap: 0 },
          statement: 2,
          rank: 1000,
        });
      }
    }
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.bodies,
      first: prepared.first,
      pairs,
      slack: 0.0025,
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [2, 3],
    );
    assert.ok(ground.upperOnlySolids?.has(2) === true, "statement 2 (most only) must be marked upper-only");
    assert.ok(ground.upperOnlySolids?.has(3) !== true, "statement 3 (least + most) must not be marked upper-only");

    const pose = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: { linear: { x: 0.2, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: Float64Array.of(0.1) },
        { body: 1, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0, 0), velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: Float64Array.of(0, 0, 0) },
      ],
    };
    const unknowns = [
      { body: 0, root: true, coordinates: Int32Array.of(0) },
      { body: 1, root: true, coordinates: Int32Array.of(0, 1, 2) },
    ];
    const scene = sweepScene(ground, pose, unknowns);

    let moveAccesses: number = 0;
    const countedMoves = new Map<number, ReadonlyMap<number, Float64Array>>();
    for (const [body, map] of scene.moves) {
      countedMoves.set(body, {
        get(link: number): Float64Array | undefined {
          ++moveAccesses;
          return map.get(link);
        },
      } as unknown as ReadonlyMap<number, Float64Array>);
    }
    const countedScene: IMeasuringScene = { ...scene, moves: countedMoves };
    const numbers = Array.from({ length: pairs.length }, (_, idx) => idx);
    const findings: StagedFinding[] = [];
    const deferred = readSolids(countedScene, solids, numbers, null, findings);
    assert.deepEqual(findings, []);
    assert.equal(deferred.length, 8, "all 8 distances remain reported in order");
    assert.equal(moveAccesses, 2, "only the 2 endpoint links of the single nearest pair (index 1) invoke moveFrameColumns");

    // Compare against full (non-deferred) evaluation: distances match bit-for-bit, and the
    // winning nearest pair (index 1) has bit-identical change & drift while tied index 2 stays zeroed.
    const fullScene: IMeasuringScene = { ...scene, upperOnlySolids: undefined };
    const full = readSolids(fullScene, solids, numbers, null, []);
    assert.equal(full.length, 8);
    for (let i: number = 0; i < 8; ++i) {
      assert.equal(deferred[i]!.pair, full[i]!.pair);
      assert.equal(deferred[i]!.distance, full[i]!.distance);
      assert.equal(deferred[i]!.exact, full[i]!.exact);
    }
    assert.deepEqual(deferred[1]!.change, full[1]!.change, "winning nearest pair Jacobian is bit-exact");
    assert.equal(deferred[1]!.drifts, full[1]!.drifts);
    assert.ok(deferred[1]!.change.some((v) => v !== 0), "winning nearest pair has non-zero Jacobian");
    assert.ok(deferred[2]!.change.every((v) => v === 0), "later tied pair (index 2) skips Jacobian assembly");

    // If a non-nearest upper-only pair is ALSO referenced by a lower-bounded statement or kept pair,
    // its Jacobian MUST still be computed.
    const mixedSolids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      ...solids,
      pairs: [
        ...pairs,
        // Reuse non-nearest pair index 0 (A0, B0) as a kept physical clearance pair (`statement: null`).
        { pair: pairs[0]!.pair, statement: null, rank: 200 },
      ],
    };
    const mixedNums = [...numbers, 8];
    moveAccesses = 0;
    const mixed = readSolids(countedScene, mixedSolids, mixedNums, null, []);
    assert.equal(mixed.length, 9);
    // Link A0 is cached across pair 1 and pair 8, so only 3 distinct links (A0, B0, B1) are read!
    assert.equal(moveAccesses, 3, "shared kept pair computes its Jacobian while remaining 6 upper-only pairs stay skipped");
    assert.deepEqual(mixed[8]!.change, full[0]!.change, "kept pair Jacobian is bit-exact");
  });

  test("unrolled readSolids Jacobian matches finite differences on rotating + translating links", (): void => {
    const sphere = (id: string) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id,
          material: "rubber",
          radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    });
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere("s0"), sphere("s1")],
    });
    assert.equal(prepared.success, true);
    const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "read-solids-fd",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: { position: { x: 0.6, y: 0.3, z: 0.2 }, rotation: TRIAL_ORIGIN.rotation } }, false),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const timed = timeStaging(staging);
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.value,
      first: Int32Array.of(0, 1),
      slack: 0.01,
      pairs: [{ pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 }],
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [],
    );
    const makePose = (dx: number, dy: number, dz: number) => ({
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(0), velocity: { linear: { x: 0.5, y: -0.3, z: 0.2 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(0) },
        { body: 1, root: { position: { x: 0.6 + dx, y: 0.3 + dy, z: 0.2 + dz }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(0), velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(0) },
      ],
    });
    const unknowns = [{ body: 1, root: true, coordinates: new Int32Array(0) }];
    const baseScene = sweepScene(ground, makePose(0, 0, 0), unknowns);
    const [baseGap] = readSolids(baseScene, solids, [0], null, []);
    assert.ok(baseGap !== undefined);
    const eps: number = 1e-6;
    const dirs: readonly [number, number, number][] = [
      [eps, 0, 0],
      [0, eps, 0],
      [0, 0, eps],
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      const [dx, dy, dz] = dirs[axis]!;
      const [plus] = readSolids(sweepScene(ground, makePose(dx, dy, dz), unknowns), solids, [0], null, []);
      const [minus] = readSolids(sweepScene(ground, makePose(-dx, -dy, -dz), unknowns), solids, [0], null, []);
      const fd: number = (plus!.distance - minus!.distance) / (2 * eps);
      assert.ok(Math.abs(baseGap.change[axis]! - fd) < 1e-8, `axis ${axis}: ${baseGap.change[axis]} vs ${fd}`);
    }
    // Drift column (body 0 linear velocity = (0.5, -0.3, 0.2) while body 0 is not in unknowns):
    // d(distance)/dt = -normal . vA = -(baseGap.change[0..2] . vA).
    const expectedDrift: number = -(
      baseGap.change[0]! * 0.5 +
      baseGap.change[1]! * -0.3 +
      baseGap.change[2]! * 0.2
    );
    assert.ok(Math.abs(baseGap.change[6]! - expectedDrift) < 1e-12, `drift: ${baseGap.change[6]} vs ${expectedDrift}`);
  });
});
