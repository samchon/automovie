import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieIKDriver, IAutoMovieTransform } from "@automovie/interface";

import { translationMatrix } from "../../test/engine/translationMatrix";
import { applyIterativeIK } from "./applyIterativeIK";

describe("applyIterativeIK", () => {
  test("FABRIK reaches a reachable goal with exact links and a fixed root", () => {
    for (const [chain, places, goal] of [
      [["r", "m", "t"], [[0, 0, 0], [1, 0, 0], [1, 1, 0]], [1.2, 0.5, 0]],
      [["a", "b", "c", "d"], [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], [1.5, 1.5, 0]],
    ] as [string[], number[][], number[]][]) {
      const world = scene(chain, places, goal);
      const missed = applyIterativeIK(driver({ solver: "fabrik", chain }), world, new Map(), new Map());
      assert.deepEqual(position(world, chain[0]!), [0, 0, 0]);
      assert.ok(missed <= 1e-4);
      assert.ok(Math.abs(distance(position(world, chain.at(-1)!), goal) - missed) < 1e-12);
      for (let i = 1; i < chain.length; ++i)
        assert.ok(
          Math.abs(distance(position(world, chain[i - 1]!), position(world, chain[i]!)) - 1) < 1e-12,
        );
    }
  });

  test("FABRIK stretches toward a goal at or beyond total reach in closed form", () => {
    // From the root, the unit links lie along the goal direction (0, 1, 0).
    for (const goal of [[0, 2, 0], [0, 5, 0]]) {
      const world = scene(["r", "m", "t"], [[0, 0, 0], [1, 0, 0], [2, 0, 0]], goal);
      world.set("hand", translationMatrix(2.5, 0, 0));
      const missed = applyIterativeIK(
        driver({ solver: "fabrik", iterations: 1 }),
        world,
        new Map([["hand", local(0.5, 0, 0)]]),
        new Map([["t", ["hand"]]]),
      );
      assert.equal(missed, goal[1]! - 2);
      assert.deepEqual(position(world, "m"), [0, 1, 0]);
      assert.deepEqual(position(world, "t"), [0, 2, 0]);
      // The root's +X turns onto +Y; the tip keeps its rotation and carries its subtree.
      assertClose(world.get("r")!.slice(0, 3), [0, 1, 0], 1e-12);
      assertClose(world.get("t")!.slice(0, 3), [1, 0, 0], 0);
      assert.deepEqual(position(world, "hand"), [0.5, 2, 0]);
    }
  });

  test("FABRIK takes the fixed fallback direction when two joints coincide", () => {
    // The backward pass pins the tip on the mid joint; +X then re-places both.
    const world = scene(["r", "m", "t"], [[0, 0, 0], [1, 0, 0], [2, 0, 0]], [1, 0, 0]);
    applyIterativeIK(driver({ solver: "fabrik" }), world, new Map(), new Map());
    assert.deepEqual(
      ["r", "m", "t"].map((id) => position(world, id)),
      [[0, 0, 0], [1, 0, 0], [2, 0, 0]],
    );
  });

  test("CCD turns a reachable chain onto the goal by rigid rotations", () => {
    const world = bent([1.2, 0.5, 0]);
    applyIterativeIK(driver({ solver: "ccd" }), world, new Map(), new Map());
    assert.ok(distance(position(world, "t"), [1.2, 0.5, 0]) <= 1e-3);
    assert.ok(Math.abs(distance(position(world, "r"), position(world, "m")) - 1) < 1e-9);
    assert.ok(Math.abs(distance(position(world, "m"), position(world, "t")) - 1) < 1e-9);

    const stretched = bent([0, 5, 0]);
    const missed = applyIterativeIK(driver({ solver: "ccd" }), stretched, new Map(), new Map());
    assert.ok(distance(position(stretched, "t"), [0, 2, 0]) <= 1e-2);
    // What the sweeps leave is told, whether the goal is out of reach or their number was too small.
    assert.ok(Math.abs(distance(position(stretched, "t"), [0, 5, 0]) - missed) < 1e-12);
  });

  test("CCD flips a single link toward a goal straight behind it on both perpendicular branches", () => {
    for (const axis of [0, 1]) {
      const tip = [0, 0, 0];
      const goal = [0, 0, 0];
      tip[axis] = 1;
      goal[axis] = -2;
      const world = scene(["r", "t"], [[0, 0, 0], tip], goal);
      applyIterativeIK(driver({ solver: "ccd", chain: ["r", "t"] }), world, new Map(), new Map());
      const flipped = [0, 0, 0];
      flipped[axis] = -1;
      assertClose(position(world, "t"), flipped, 1e-9);
    }
  });

  test("leaves a chain whose tip is on the goal unmoved", () => {
    for (const solver of ["ccd", "fabrik"] as const) {
      const world = bent([1, 1, 0]);
      applyIterativeIK(driver({ solver }), world, new Map(), new Map());
      assert.deepEqual(
        ["r", "m", "t"].map((id) => position(world, id)),
        [[0, 0, 0], [1, 0, 0], [1, 1, 0]],
      );
    }
  });

  test("blends positions linearly by influence", () => {
    const solved = bent([1.2, 0.5, 0]);
    applyIterativeIK(driver({ solver: "ccd" }), solved, new Map(), new Map());
    const half = bent([1.2, 0.5, 0]);
    applyIterativeIK(driver({ solver: "ccd", influence: 0.5 }), half, new Map(), new Map());
    const tip = position(solved, "t");
    assertClose(position(half, "t"), [(1 + tip[0]!) / 2, (1 + tip[1]!) / 2, tip[2]! / 2], 1e-12);

    const still = bent([1.2, 0.5, 0]);
    applyIterativeIK(driver({ solver: "fabrik", influence: 0 }), still, new Map(), new Map());
    assert.deepEqual(position(still, "t"), [1, 1, 0]);
  });

  test("runs ten sweeps when the iteration budget is null", () => {
    // An unreachable goal keeps CCD moving, so each budget gives its own chain.
    const solve = (iterations: number | null): number[][] => {
      const world = bent([0, 5, 0]);
      applyIterativeIK(driver({ solver: "ccd", iterations }), world, new Map(), new Map());
      return ["m", "t"].map((id) => position(world, id));
    };
    assert.deepEqual(solve(null), solve(10));
    assert.notDeepEqual(solve(null), solve(11));
  });

  test("refuses invalid drivers and missing nodes before writing", () => {
    for (const [change, message] of [
      [{ influence: 1.1 }, /iterative IK influence must be between 0 and 1, but was 1.1/],
      [{ influence: -Infinity }, /iterative IK influence must be between 0 and 1/],
      [{ iterations: 0 }, /iterative IK iterations must be a positive integer.*0/],
      [{ chain: ["r"] }, /iterative IK chain needs at least 2 nodes, but had 1/],
      [{ chain: ["r", "r", "t"] }, /iterative IK segment 0 length must be > 0, but was 0/],
      [{ chain: ["r", "missing", "t"] }, /iterative IK chain node "missing" was not provided/],
      [{ goal: "missing" }, /iterative IK goal node "missing" was not provided/],
    ] as [Partial<IAutoMovieIKDriver>, RegExp][]) {
      const world = bent([1.2, 0.5, 0]);
      const before = new Map(world);
      assert.throws(() => applyIterativeIK(driver(change), world, new Map(), new Map()), message);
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
    solver: "fabrik",
    iterations: 50,
    influence: 1,
    ...change,
  };
}

/** A chain of unit links bent at a right angle, and its goal. */
function bent(goal: number[]): Map<string, number[]> {
  return scene(["r", "m", "t"], [[0, 0, 0], [1, 0, 0], [1, 1, 0]], goal);
}

function scene(chain: string[], places: number[][], goal: number[]): Map<string, number[]> {
  const world = new Map<string, number[]>(
    chain.map((id, i) => [id, translationMatrix(places[i]![0]!, places[i]![1]!, places[i]![2]!)]),
  );
  world.set("g", translationMatrix(goal[0]!, goal[1]!, goal[2]!));
  return world;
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

function distance(a: number[], b: number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

function assertClose(actual: number[], expected: number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) =>
    assert.ok(Math.abs(actual[i]! - value) <= tolerance, `${i}: ${actual[i]} vs ${value}`),
  );
}
