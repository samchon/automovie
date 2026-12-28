import type { IAutoMovieResolvedBody, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { drawRig } from "../test/drawRig";
import { stageBases } from "../test/stageBases";
import { couplingRequirements } from "./couplingRequirements";
import { prepareRing } from "./prepareRing";

describe("repeating table and ring coupling requirements", (): void => {
  test("repeating table coupling checks cubics over visited rounds without sampling searchFaults", (): void => {
    const rig: IAutoMovieRig = {
      ...drawRig([-1, 0, 1]),
      couplings: [{
        type: "table", id: "gear", leader: { of: "j1" }, follower: { of: "j2" }, repeats: true,
        rows: [{ leader: 0, follower: 0 }, { leader: 180, follower: 360 }, { leader: 360, follower: 540 }],
      }],
    };
    const { staging, schedule } = stageBases([rig], [[]], [], 2);
    const reqs = couplingRequirements({ staging, reads: { roots: Int32Array.of(0, 3), statements: [], bodies: [], ties: [] } }, 0, { start: 0, end: 2 });
    assert.equal(reqs.length, 1);

    let reads = 0;
    const leaderRaw = Float64Array.of(0, 270, 0, 0);
    const followerRaw = Float64Array.of(0, 450, 0, 0);
    const watch = (raw: Float64Array) => new Proxy(raw, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const leader = watch(leaderRaw);
    const follower = watch(followerRaw);
    const result = reqs[0]!.test(
      {
        props: { staging, schedule } as never,
        pieces: () => [],
        joints: () => [{
          start: 0,
          end: 2,
          read: () => ({ start: 0, seconds: 2, curves: [follower, leader] }),
        }],
      },
      { start: 0, end: 2 },
      () => null,
    );
    assert.ok(result.faults.length > 0, "must detect repeating-table mismatch");
    // Exact piecewise cubic check reads each visited piece once (<= 200 reads);
    // boundFaults/searchFaults samples 60+ frames and halves (> 1000 reads).
    assert.ok(reads <= 200, `expected <= 200 curve coefficient reads for exact repeating table check, got ${reads}`);

    // Matching piecewise follower over 2 rounds passes with zero faults.
    const ok = reqs[0]!.test(
      {
        props: { staging, schedule } as never,
        pieces: () => [],
        joints: () => [
          { start: 0, end: 1, read: () => ({ start: 0, seconds: 1, curves: [Float64Array.of(0, 360, 0, 0), Float64Array.of(0, 180, 0, 0)] }) },
          { start: 1, end: 2, read: () => ({ start: 1, seconds: 1, curves: [Float64Array.of(360, 180, 0, 0), Float64Array.of(180, 180, 0, 0)] }) },
          { start: 2, end: 3, read: () => ({ start: 2, seconds: 1, curves: [Float64Array.of(540, 360, 0, 0), Float64Array.of(360, 180, 0, 0)] }) },
        ],
      },
      { start: 0, end: 3 },
      () => null,
    );
    assert.deepEqual(ok.faults, []);
  });

  test("prepareRing reads only loop coupling coordinates and skips unrelated limbs", (): void => {
    // base(0) -> crank(1, j1) -> top(2, j2); base(0) -> rocker(3, j3); base(0) -> tail0(4, j4) -> tail1(5, j5)
    const rawRig = drawRig([-1, 0, 1, 0, 0, 4]);
    const { staging, schedule } = stageBases([rawRig], [[]], [{
      from: 0, to: 1, keys: [
        [0, [{ of: "j4", value: 0 }, { of: "j5", value: 0 }]],
        [1, [{ of: "j4", value: 30 }, { of: "j5", value: 20 }]],
      ],
    }], 1);
    const body: IAutoMovieResolvedBody = staging.bodies[0]!;
    const laid = AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] });
    assert.ok(laid.success);
    const loop = {
      type: "loop" as const,
      a: { link: 2, transform: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      b: { link: 3, transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      hold: {},
    };
    const reads = {
      roots: Int32Array.of(0, 1 + body.rig.coordinates.length),
      bodies: [],
      ties: [],
      statements: staging.statements.map(() => ({
        reads: new Int32Array(0),
        moves: new Int32Array(0),
        ends: [],
        world: false,
        unknowns: [],
        may: [],
        changes: new Int32Array(0),
        values: [],
        statements: new Int32Array(0),
        loose: new Int32Array(0),
        masses: new Int32Array(0),
        carried: new Int32Array(0),
      })),
    };
    const check = prepareRing({ staging, reads }, 0, loop);
    let tailReads = 0;
    const pieces = laid.value.map((piece) => ({
      ...piece,
      coordinates: piece.coordinates.map((curve, coord) => {
        if (coord < 3 || curve === null) return curve;
        return new Proxy(curve, {
          get(target, key) {
            if (key === "coefficients" || key === "times") ++tailReads;
            return Reflect.get(target, key, target);
          },
        });
      }),
    }));
    check(
      { staging, schedule, reads, pieces, wanted: [], masses: [], demand: null } as never,
      { start: 0, end: 1 },
      () => null,
    );
    // Tail joints (j4, j5) are outside the loop between link 2 and link 3 and must not be read.
    assert.equal(tailReads, 0, `expected 0 reads on unrelated tail curves, got ${tailReads}`);
  });
});
