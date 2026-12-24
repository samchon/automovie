import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAimDriver,
  IAutoMovieCopyDriver,
  IAutoMovieDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieIKDriver,
  IAutoMovieParentDriver,
  IAutoMovieTransform,
} from "@automovie/interface";

import { translationMatrix } from "../../test/engine/translationMatrix";

import { prepareResolveWorldDrivers } from "./prepareResolveWorldDrivers";

const copy: IAutoMovieCopyDriver = {
  type: "copy",
  owner: "follower",
  source: "anchor",
  translation: true,
  rotation: false,
  scale: false,
  influence: 1,
};
const driven: IAutoMovieDrivenDriver = {
  type: "driven",
  source: { kind: "pointer", pointer: "/input", valueType: "scalar" },
  output: { kind: "pointer", pointer: "/output", valueType: "scalar" },
  inRange: { from: 0, to: 1 },
  outRange: { from: 0, to: 1 },
};
const parent: IAutoMovieParentDriver = {
  type: "parent",
  owner: "follower",
  parent: "anchor",
  translation: true,
  rotation: false,
  scale: false,
};
const aim: IAutoMovieAimDriver = {
  type: "aim",
  owner: "observer",
  target: "follower",
  aimAxis: { x: 1, y: 0, z: 0 },
  upAxis: { x: 0, y: 0, z: 1 },
  worldUp: { x: 0, y: 0, z: 1 },
  influence: 1,
};

describe("prepareResolveWorldDrivers", () => {
  test("runs world passes in input order and returns a fresh deferred list", () => {
    const short = ik("twoBone", ["root", "tip"]);
    const read = prepareResolveWorldDrivers(
      [copy, parent, driven, aim, short],
      new Map([["observer", ["tip"]]]),
    );
    const local = new Map([["tip", at(2, 0, 0)]]);

    for (const direction of [1, -1, 1]) {
      const world = new Map([
        ["anchor", translationMatrix(0, direction * 3, 0)],
        ["follower", translationMatrix(3, 0, 0)],
        ["observer", translationMatrix(0, 0, 0)],
        ["tip", translationMatrix(2, 0, 0)],
      ]);
      const { deferred, misses }: { deferred: IAutoMovieDriver[]; misses: unknown[] } = read(world, local);

      // Aim looks along the new Y position, after the parent moved the target.
      assertClose(world.get("observer")!.slice(0, 3), [0, direction, 0]);
      assertClose(world.get("tip")!.slice(12, 15), [0, direction * 2, 0]);
      assert.deepEqual(deferred, [copy, driven, short]);
      assert.deepEqual(misses, []);
      deferred.reverse();
    }
  });

  test("applies three-node two-bone, CCD and FABRIK chains and defers other two-bone lengths", () => {
    for (const solver of ["twoBone", "ccd", "fabrik"] as const) {
      const world = new Map([
        ["r", translationMatrix(0, 0, 0)],
        ["m", translationMatrix(1, 0, 0)],
        ["t", translationMatrix(2, 0, 0)],
        ["g", translationMatrix(1.5, 0.5, 0)],
      ]);
      const { deferred, misses } = prepareResolveWorldDrivers(
        [{ ...ik(solver, ["r", "m", "t"]), iterations: 1_000 }], new Map(),
      )(world, new Map());
      assert.deepEqual([deferred, misses], [[], []]);
      const [x, y] = world.get("t")!.slice(12, 14);
      assert.ok(Math.hypot(x! - 1.5, y! - 0.5) <= 1e-4);
    }
    for (const chain of [["r", "t"], ["r", "m", "n", "t"]]) {
      const lengthy = ik("twoBone", chain);
      assert.deepEqual(prepareResolveWorldDrivers([lengthy], new Map())(new Map(), new Map()), { deferred: [lengthy], misses: [] });
    }
  });

  test("names each goal that a chain does not reach, with the metres that are left", () => {
    // Links of 0.4 m and 0.5 m end 0.6 m before a goal at 1.5 m.
    for (const solver of ["twoBone", "fabrik"] as const) {
      const missed = (influence: number) => {
        const world = new Map([
          ["r", translationMatrix(0, 0, 0)],
          ["m", translationMatrix(0.4, 0, 0)],
          ["t", translationMatrix(0.9, 0, 0)],
          ["g", translationMatrix(0, 1.5, 0)],
        ]);
        return prepareResolveWorldDrivers([{ ...ik(solver, ["r", "m", "t"]), influence }], new Map())(world, new Map()).misses;
      };
      for (const influence of [0.25, 1]) {
        const [miss, ...others] = missed(influence);
        assert.ok(miss !== undefined && others.length === 0);
        assert.deepEqual([miss.tip, miss.goal], ["t", "g"]);
        assert.ok(Math.abs(miss.distance - 0.6) < 1e-12);
      }
      assert.deepEqual(missed(0), []);
    }
  });

  test("selects each pass once, before any call", () => {
    let reads = 0;
    const counted = [copy, parent, aim, ik("twoBone", ["r", "t"])].map((driver) => {
      const proxy = { ...driver };
      Object.defineProperty(proxy, "type", {
        enumerable: true,
        get: () => (++reads, driver.type),
      });
      return proxy as IAutoMovieDriver;
    });
    const read = prepareResolveWorldDrivers(counted, new Map());
    const prepared = reads;
    assert.ok(prepared > 0);
    for (const target of [3, -3, 3, 0])
      read(
        new Map([
          ["anchor", translationMatrix(0, target, 0)],
          ["follower", translationMatrix(3, 0, 0)],
          ["observer", translationMatrix(0, 0, 0)],
        ]),
        new Map(),
      );
    assert.equal(reads, prepared);
  });

  test("refuses invalid drivers at use and recovers on a later call", () => {
    const invalid = prepareResolveWorldDrivers([{ ...aim, influence: 1.1 }], new Map());
    assert.throws(() => invalid(new Map(), new Map()), /aim influence must be between 0 and 1/);

    const read = prepareResolveWorldDrivers([aim], new Map());
    const rest = translationMatrix(0, 0, 0);
    const world = new Map([["observer", rest]]);
    assert.throws(() => read(world, new Map()), /aim target node "follower" was not provided/);
    assert.equal(world.get("observer"), rest);
    world.set("follower", translationMatrix(0, 2, 0));
    assert.deepEqual(read(world, new Map()), { deferred: [], misses: [] });
    assertClose(world.get("observer")!.slice(0, 3), [0, 1, 0]);
  });

  test("defers a copy while applying the aim in the same pass", () => {
    const world = new Map([["observer", translationMatrix(0, 0, 0)], ["follower", translationMatrix(0, 2, 0)]]);
    assert.deepEqual(prepareResolveWorldDrivers([aim, copy], new Map())(world, new Map()).deferred, [copy]);
    assertClose(world.get("observer")!.slice(0, 3), [0, 1, 0]);
  });
});

function ik(solver: IAutoMovieIKDriver["solver"], chain: string[]): IAutoMovieIKDriver {
  return { type: "ik", solver, chain, goal: "g", pole: null, iterations: null, influence: 1 };
}

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function assertClose(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries())
    assert.ok(Math.abs(actual[i]! - value) < 1e-12);
}
