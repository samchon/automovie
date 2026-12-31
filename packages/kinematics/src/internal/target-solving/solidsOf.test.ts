import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { indexPairs } from "./indexPairs";
import { solidsOf } from "./solidsOf";

const ORIGIN = { x: 0, y: 0, z: 0 } as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("solidsOf", (): void => {
  test("excludes other parts' clearance goal pairs and unmovable kept pairs while retaining own goals and movable subtree pairs", (): void => {
    const handRig: IAutoMovieRig = {
      type: "rig",
      id: "hand",
      materials: [{ id: "skin", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "palm", mass: null, solids: [] },
        {
          id: "proximal",
          mass: null,
          solids: [{ kind: "sphere", id: "p", material: "skin", radius: 0.01, transform: { position: ORIGIN, rotation: STILL } }],
        },
        {
          id: "distal",
          mass: null,
          solids: [{ kind: "sphere", id: "d", material: "skin", radius: 0.01, transform: { position: ORIGIN, rotation: STILL } }],
        },
      ],
      joints: [
        {
          id: "proximal",
          parent: "palm",
          child: "proximal",
          frame: { position: ORIGIN, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 90 }, rest: 0 }],
          },
        },
        {
          id: "distal",
          parent: "proximal",
          child: "distal",
          frame: { position: { x: 0, y: 0.03, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 90 }, rest: 0 }],
          },
        },
      ],
    };
    const ballRig: IAutoMovieRig = {
      type: "rig",
      id: "ball",
      materials: [{ id: "hide", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "ball",
          mass: null,
          solids: [{ kind: "sphere", id: "hull", material: "hide", radius: 0.03, transform: { position: ORIGIN, rotation: STILL } }],
        },
      ],
    };
    const resolvedHand = AutoMovieKinematicsRigAdmission.admit({ rig: handRig }).value!;
    const resolvedBall = AutoMovieKinematicsRigAdmission.admit({ rig: ballRig }).value!;
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: [resolvedHand, resolvedBall],
    }).value!;
    // Global link indices: 0=palm, 1=proximal, 2=distal, 3=ball.
    const meetingStmt = 0;
    const goalProximalStmt = 1;
    const goalDistalStmt = 2;
    const staging = {
      bodies: [
        { id: "hand", fixed: true, start: null, from: 0, to: 1, rig: resolvedHand },
        { id: "ball", fixed: true, start: null, from: 0, to: 1, rig: resolvedBall },
      ],
      statements: [
        { statement: { type: "meeting" } },
        { statement: { type: "goal" } },
        { statement: { type: "goal" } },
      ],
    } as unknown as Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
    const allSolids: NonNullable<AutoMovieKinematicsPoseSolve.IProps["solids"]> = {
      bodies: prepared.bodies,
      first: prepared.first,
      slack: 0.0005,
      pairs: [
        { pair: { type: "apart", a: 1, b: 3, gap: 0 }, statement: meetingStmt, rank: 200 },
        { pair: { type: "apart", a: 2, b: 3, gap: 0 }, statement: meetingStmt, rank: 200 },
        { pair: { type: "apart", a: 1, b: 3, gap: 0 }, statement: goalProximalStmt, rank: 1000 },
        { pair: { type: "apart", a: 2, b: 3, gap: 0 }, statement: goalDistalStmt, rank: 1000 },
      ],
    };

    const readsOf = (...may: readonly IAutoMovieResolvedPart.IUnknown[]) =>
      ({ statements: staging.statements.map(() => ({ may })) }) as unknown as Pick<IAutoMovieResolvedReads, "statements">;
    const reads = readsOf({ body: 0, root: false, coordinates: Int32Array.of(0, 1) });

    // Part 1: distal joint only (coord 1 -> moves link 2 only).
    const distalUnknowns: readonly IAutoMovieResolvedPart.IUnknown[] = [
      { body: 0, root: false, coordinates: Int32Array.of(1) },
    ];
    const distalSolids = solidsOf(
      allSolids,
      prepared.first,
      new Set([0]),
      new Set(),
      new Set([goalDistalStmt]),
      { staging, reads, unknowns: distalUnknowns },
    );
    const ballGivesWay = solidsOf(allSolids, prepared.first, new Set([0]), new Set(), new Set([goalDistalStmt]), {
      staging, reads: readsOf({ body: 1, root: true, coordinates: new Int32Array(0) }), unknowns: distalUnknowns,
    });
    assert.deepEqual(ballGivesWay?.pairs.map(({ statement }) => statement), [goalDistalStmt], "a meeting that lets only the ball move asks nothing of the hand");
    assert.ok(distalSolids !== null);
    assert.deepEqual(
      distalSolids.pairs.map(({ pair, statement }) => [pair.a, pair.b, statement]),
      [
        [2, 3, meetingStmt],
        [2, 3, goalDistalStmt],
      ],
      "distal part must exclude proximal goal AND unmovable proximal solid meeting pair",
    );

    // Part 0: proximal joint (coord 0 -> moves links 1 and 2).
    const proximalUnknowns: readonly IAutoMovieResolvedPart.IUnknown[] = [
      { body: 0, root: false, coordinates: Int32Array.of(0) },
    ];
    const proximalSolids = solidsOf(
      allSolids,
      prepared.first,
      new Set([0]),
      new Set(),
      new Set([goalProximalStmt]),
      { staging, reads, unknowns: proximalUnknowns },
    );
    assert.ok(proximalSolids !== null);
    assert.deepEqual(
      proximalSolids.pairs.map(({ pair, statement }) => [pair.a, pair.b, statement]),
      [
        [1, 3, meetingStmt],
        [2, 3, meetingStmt],
        [1, 3, goalProximalStmt],
      ],
      "proximal part must keep both moved meeting pairs and exclude the distal goal pair",
    );
  });

  test("omits rigid same-body kept self-pairs when only root or joints at/above LCA move, and keeps them when a joint below LCA or coupled joint moves", (): void => {
    const bodyRig: IAutoMovieRig = {
      type: "rig",
      id: "figure",
      materials: [{ id: "skin", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "hips",
          mass: null,
          solids: [{ kind: "sphere", id: "h", material: "skin", radius: 0.05, transform: { position: ORIGIN, rotation: STILL } }],
        },
        {
          id: "chest",
          mass: null,
          solids: [{ kind: "sphere", id: "c", material: "skin", radius: 0.05, transform: { position: ORIGIN, rotation: STILL } }],
        },
        {
          id: "hand",
          mass: null,
          solids: [{ kind: "sphere", id: "a", material: "skin", radius: 0.03, transform: { position: ORIGIN, rotation: STILL } }],
        },
        {
          id: "leg",
          mass: null,
          solids: [{ kind: "sphere", id: "l", material: "skin", radius: 0.04, transform: { position: ORIGIN, rotation: STILL } }],
        },
      ],
      joints: [
        {
          id: "spine",
          parent: "hips",
          child: "chest",
          frame: { position: { x: 0, y: 0.3, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -45, most: 45 }, rest: 0 }],
          },
        },
        {
          id: "arm",
          parent: "chest",
          child: "hand",
          frame: { position: { x: 0.2, y: 0.1, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "swing", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }],
          },
        },
        {
          id: "hip",
          parent: "hips",
          child: "leg",
          frame: { position: { x: 0.1, y: -0.1, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "swing", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }],
          },
        },
      ],
    };
    const resolved = AutoMovieKinematicsRigAdmission.admit({ rig: bodyRig }).value!;
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [resolved] }).value!;
    // Local link indices: 0=hips, 1=chest, 2=hand, 3=leg.
    // Coordinates: 0=spine.bend (link 1), 1=arm.swing (link 2), 2=hip.swing (link 3).
    const staging = {
      bodies: [{ id: "figure", fixed: false, start: null, from: 0, to: 1, rig: resolved }],
      statements: [],
    } as unknown as Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
    const reads = { statements: [] } as unknown as Pick<IAutoMovieResolvedReads, "statements">;
    const allSolids: NonNullable<AutoMovieKinematicsPoseSolve.IProps["solids"]> = {
      bodies: prepared.bodies,
      first: prepared.first,
      slack: 0.0005,
      pairs: [
        { pair: { type: "apart", a: 2, b: 1, gap: 0 }, statement: null, rank: 0 }, // hand vs chest (LCA = chest)
        { pair: { type: "apart", a: 2, b: 0, gap: 0 }, statement: null, rank: 0 }, // hand vs hips (LCA = hips)
      ],
    };

    // Free root + leg coordinate moves neither arm nor spine: both arm-vs-trunk self-pairs are rigidly invariant.
    const rootAndLeg = solidsOf(
      allSolids,
      prepared.first,
      new Set([0]),
      new Set(),
      new Set(),
      { staging, reads, unknowns: [{ body: 0, root: true, coordinates: Int32Array.of(2) }] },
    );
    assert.equal(rootAndLeg, null, "root + leg unknowns cannot change hand-vs-chest or hand-vs-hips distance");

    // Spine coordinate (link 1) is AT LCA(hand, chest)=chest (invariant!) but BELOW LCA(hand, hips)=hips (movable!).
    const spineOnly = solidsOf(
      allSolids,
      prepared.first,
      new Set([0]),
      new Set(),
      new Set(),
      { staging, reads, unknowns: [{ body: 0, root: true, coordinates: Int32Array.of(0) }] },
    );
    assert.ok(spineOnly !== null);
    assert.deepEqual(
      spineOnly.pairs.map(({ pair }) => [pair.a, pair.b]),
      [[2, 0]],
      "spine moves hand relative to hips, while chest and hand rotate rigidly together",
    );

    // Arm coordinate (link 2) is below both LCAs: both pairs must stay.
    const armOnly = solidsOf(
      allSolids,
      prepared.first,
      new Set([0]),
      new Set(),
      new Set(),
      { staging, reads, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(1) }] },
    );
    assert.ok(armOnly !== null);
    assert.deepEqual(
      armOnly.pairs.map(({ pair }) => [pair.a, pair.b]),
      [[2, 1], [2, 0]],
    );

    // Only the leg is open. Its follower is in a separate subtree, on both queried pairs.
    const coupled = AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...bodyRig,
        couplings: [{
          type: "table", id: "stride",
          leader: { of: "hip", axis: "swing" },
          follower: { of: "arm", axis: "swing" },
          rows: [{ leader: -90, follower: 45 }, { leader: 90, follower: -45 }],
        }],
      },
    });
    assert.ok(coupled.success);
    const scope = {
      staging: { ...staging, bodies: [{ ...staging.bodies[0]!, rig: coupled.value }] },
      reads,
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(2) }],
    };
    for (const selection of [scope, { ...scope, index: indexPairs(allSolids.pairs) }]) {
      const result = solidsOf(
        allSolids, prepared.first, new Set([0]), new Set(), new Set(), selection,
      );
      assert.deepEqual(result?.pairs, allSolids.pairs);
    }
  });
});
