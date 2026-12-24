import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieIKDriver, IAutoMovieTransform } from "@automovie/interface";

import { translationMatrix } from "../../test/engine/translationMatrix";
import { applyTwoBoneIK } from "./applyTwoBoneIK";

// A straight unit-link limb reaching a goal 1.5 m away bends its root by
// acos(0.75), from the law of cosines (1 + 1.5^2 - 1) / (2 * 1.5).
const COS: number = 0.75;
const SIN: number = Math.sqrt(1 - COS * COS);

describe("applyTwoBoneIK", () => {
  test("lands the tip on a reachable goal and bends toward the pole", () => {
    const world = limb([[0, 0, 0], [1, 0, 0], [1, 1, 0]], [1.2, 0.5, 0]);
    world.set("p", translationMatrix(0.5, 1, 0));
    applyTwoBoneIK(driver({ pole: { node: "p", angle: 0 } }), world, new Map(), new Map());
    const [root, mid, tip] = ["r", "m", "t"].map((id) => position(world, id));
    assert.deepEqual(root, [0, 0, 0]);
    assertClose(tip!, [1.2, 0.5, 0], 1e-12);
    assert.ok(Math.abs(length(mid!) - 1) < 1e-12);
    assert.ok(Math.abs(distance(mid!, tip!) - 1) < 1e-12);
    // The mid joint leaves the root-goal line on the pole's side of it.
    assert.ok(Math.abs(mid![2]!) < 1e-12);
    assert.ok(-0.5 * mid![0]! + 1.2 * mid![1]! > 0);
  });

  test("keeps the current bend side without a pole node", () => {
    const world = limb([[0, 0, 0], [1, 0, 0], [1, 1, 0]], [1.2, 0.5, 0]);
    applyTwoBoneIK(driver({ pole: { node: null, angle: 0 } }), world, new Map(), new Map());
    const mid = position(world, "m");
    assertClose(position(world, "t"), [1.2, 0.5, 0], 1e-12);
    // The upper link started on the clockwise side of the goal line, as it stays.
    assert.ok(-0.5 * mid[0]! + 1.2 * mid[1]! < 0);
  });

  test("bends a straight limb in a fixed perpendicular plane, rolled by the pole angle", () => {
    for (const [places, goal, pole, mid] of [
      // cross(+X, +Y) = +Z, so the bend turns +X toward +Y.
      [[[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0], null, [COS, SIN, 0]],
      // A limb along +Y falls back to cross(+Y, +X) = -Z, which turns it toward +X.
      [[[0, 0, 0], [0, 1, 0], [0, 2, 0]], [0, 1.5, 0], null, [SIN, COS, 0]],
      // A 90 degree roll about +X carries the +Z bend axis to -Y.
      [[[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0], { node: null, angle: 90 }, [COS, 0, SIN]],
    ] as [number[][], number[], IAutoMovieIKDriver["pole"], number[]][]) {
      const world = limb(places, goal);
      applyTwoBoneIK(driver({ pole }), world, new Map(), new Map());
      assertClose(position(world, "m"), mid, 1e-12);
      assertClose(position(world, "t"), goal, 1e-12);
    }
  });

  test("takes the nearest pose to a goal out of reach and tells the distance that is left", () => {
    // The triangle of the two links bounds the reach by their sum and their difference.
    for (const [lower, goal, tip, missed] of [
      [1, [0, 5, 0], [0, 2, 0], 3],
      // Two equal links fold back onto the root, first along the upper link.
      [1, [0, 0, 0], [0, 0, 0], 0],
      [0.25, [0, 0.5, 0], [0, 0.75, 0], 0.25],
      [0.25, [0, 1, 0], [0, 1, 0], 0],
    ] as [number, number[], number[], number][]) {
      const world = limb([[0, 0, 0], [1, 0, 0], [1 + lower, 0, 0]], goal);
      const distance = applyTwoBoneIK(driver({}), world, new Map(), new Map());
      assertClose(position(world, "t"), tip, 1e-12);
      assert.ok(Math.abs(distance - missed) < 1e-12);
    }
    // What the influence leaves of the way is asked for, so it is no miss.
    const half = limb([[0, 0, 0], [0.4, 0, 0], [0.9, 0, 0]], [1.5, 0, 0]);
    assert.ok(Math.abs(applyTwoBoneIK(driver({ influence: 0.5 }), half, new Map(), new Map()) - 0.6) < 1e-12);
  });

  test("turns the links, keeps the tip rotation and carries the tip subtree", () => {
    const world = limb([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]);
    world.set("hand", translationMatrix(2.5, 0, 0));
    applyTwoBoneIK(
      driver({}),
      world,
      new Map([["hand", local(0.5, 0, 0)]]),
      new Map([["t", ["hand"]]]),
    );
    // Each link's local +X follows the link's new direction.
    assertClose(world.get("r")!.slice(0, 3), [COS, SIN, 0], 1e-12);
    assertClose(world.get("m")!.slice(0, 3), [COS, -SIN, 0], 1e-12);
    assert.deepEqual(world.get("t")!.slice(0, 12), translationMatrix(0, 0, 0).slice(0, 12));
    assertClose(position(world, "hand"), [2, 0, 0], 1e-12);
  });

  test("blends positions by influence and never moves the root", () => {
    const full = limb([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]);
    applyTwoBoneIK(driver({}), full, new Map(), new Map());
    const half = limb([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]);
    applyTwoBoneIK(driver({ influence: 0.5 }), half, new Map(), new Map());
    assertClose(position(half, "m"), [(1 + COS) / 2, SIN / 2, 0], 1e-12);
    assertClose(position(half, "t"), [1.75, 0, 0], 1e-12);
    assert.deepEqual(position(half, "r"), [0, 0, 0]);

    const still = limb([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]);
    applyTwoBoneIK(driver({ influence: 0 }), still, new Map(), new Map());
    assert.deepEqual(still, limb([[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]));
  });

  test("refuses invalid influence, collapsed links and missing nodes", () => {
    for (const [places, change, message] of [
      [null, { influence: -0.1 }, /two-bone IK influence must be between 0 and 1, but was -0.1/],
      [[[0, 0, 0], [0, 0, 0], [0, 1, 0]], {}, /two-bone IK upper bone length must be > 0, but was 0/],
      [[[0, 0, 0], [1, 0, 0], [1, 0, 0]], {}, /two-bone IK lower bone length must be > 0, but was 0/],
      [null, { chain: ["x", "m", "t"] }, /two-bone IK root node "x" was not provided/],
      [null, { chain: ["r", "x", "t"] }, /two-bone IK mid node "x" was not provided/],
      [null, { chain: ["r", "m", "x"] }, /two-bone IK tip node "x" was not provided/],
      [null, { goal: "x" }, /two-bone IK goal node "x" was not provided/],
      [null, { pole: { node: "x", angle: 0 } }, /two-bone IK pole node "x" was not provided/],
    ] as [number[][] | null, Partial<IAutoMovieIKDriver>, RegExp][]) {
      const world = limb(places ?? [[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1.5, 0, 0]);
      const before = new Map(world);
      assert.throws(() => applyTwoBoneIK(driver(change), world, new Map(), new Map()), message);
      assert.deepEqual(world, before);
    }
  });
});

function driver(change: Partial<IAutoMovieIKDriver>): IAutoMovieIKDriver {
  return {
    type: "ik",
    chain: ["r", "m", "t"],
    goal: "g",
    pole: null,
    solver: "twoBone",
    iterations: null,
    influence: 1,
    ...change,
  };
}

function limb(places: number[][], goal: number[]): Map<string, number[]> {
  return new Map(
    [...places, goal].map((p, i) => [["r", "m", "t", "g"][i]!, translationMatrix(p[0]!, p[1]!, p[2]!)]),
  );
}

function local(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function position(world: Map<string, number[]>, id: string): number[] {
  return world.get(id)!.slice(12, 15);
}

function length(v: number[]): number {
  return Math.hypot(v[0]!, v[1]!, v[2]!);
}

function distance(a: number[], b: number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

function assertClose(actual: number[], expected: number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) =>
    assert.ok(Math.abs(actual[i]! - value) <= tolerance, `${i}: ${actual[i]} vs ${value}`),
  );
}
