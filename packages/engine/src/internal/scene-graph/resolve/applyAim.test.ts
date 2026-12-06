import type { IAutoMovieAimDriver, IAutoMovieTransform } from "@automovie/interface";

import { translationMatrix } from "../../../../../../tooling/test-runner/src/support/engine/translationMatrix";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { applyAim } from "./applyAim";

// 0.05 degrees, inside the identity deadzone an older shortest-arc helper
// snapped to (#643).
const TINY: number = (0.05 * Math.PI) / 180;

describe("applyAim", () => {
  test("points the aim axis at the target, even a twentieth of a degree off it", () => {
    for (const [target, aimAxis, expected] of [
      [[5, 0, 0], [0, 0, -1], [1, 0, 0]],
      [[0, 0, -5], [0, 0, -1], [0, 0, -1]],
      [[10 * Math.sin(TINY), 0, -10 * Math.cos(TINY)], [0, 0, -1], [Math.sin(TINY), 0, -Math.cos(TINY)]],
      // Straight behind, on each branch of the antiparallel perpendicular choice.
      [[0, 0, 5], [0, 0, -1], [0, 0, 1]],
      [[-5, 0, 0], [1, 0, 0], [-1, 0, 0]],
    ] as number[][][]) {
      const world = scene(target!);
      applyAim(aim({ aimAxis: vector(aimAxis!) }), world, new Map(), new Map());
      assertClose(turn(world.get("o")!, aimAxis!), expected!, 1e-12);
    }
  });

  test("rolls the up axis toward world up unless either lies along the aim", () => {
    for (const [target, change, up] of [
      // Rolled: the shortest arc keeps +Y up, and world up asks for +Z.
      [[5, 0, 0], { worldUp: { x: 0, y: 0, z: 1 } }, [0, 0, 1]],
      // World up along the aim: the shortest arc from -Z to +Y carries +Y to +Z.
      [[0, 5, 0], {}, [0, 0, 1]],
      // Up axis along the aim axis: no roll, the shortest arc about +Y keeps +Y.
      [[5, 0, 0], { upAxis: { x: 0, y: 0, z: -1 }, worldUp: { x: 0, y: 0, z: 1 } }, [0, 1, 0]],
    ] as [number[], Partial<IAutoMovieAimDriver>, number[]][]) {
      const world = scene(target);
      applyAim(aim(change), world, new Map(), new Map());
      assertClose(turn(world.get("o")!, [0, 1, 0]), up, 1e-12);
    }
  });

  test("slerps from the current rotation by influence and keeps place and scale", () => {
    const world = scene([5, 0, 0]);
    world.set("o", [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 0, 0, 1]);
    applyAim(aim({ influence: 0.5 }), world, new Map(), new Map());
    const owner = world.get("o")!;
    assertClose(turn(owner, [0, 0, -1]).map((v) => v / 2), [Math.SQRT1_2, 0, -Math.SQRT1_2], 1e-12);
    assert.deepEqual(owner.slice(12, 16), [1, 0, 0, 1]);
    for (const column of [0, 4, 8])
      assert.ok(Math.abs(Math.hypot(...owner.slice(column, column + 3)) - 2) < 1e-12);

    const still = scene([5, 0, 0]);
    applyAim(aim({ influence: 0 }), still, new Map(), new Map());
    assert.deepEqual(still, scene([5, 0, 0]));
  });

  test("recomposes the owner subtree", () => {
    // Turning -Z onto +Y is a quarter turn about +X, which carries local +Y to +Z.
    const world = scene([0, 5, 0]);
    applyAim(aim({}), world, new Map([["c", local(0, 2, 0)]]), new Map([["o", ["c"]]]));
    assertClose(world.get("c")!.slice(12, 15), [0, 0, 2], 1e-12);
  });

  test("refuses invalid drivers before reading the world, then missing nodes", () => {
    const zero = { x: 0, y: 0, z: 0 };
    for (const [change, message] of [
      [{ influence: 1.1 }, /world driver aim influence must be between 0 and 1, but was 1.1/],
      [{ aimAxis: zero }, /world driver aim aimAxis must be non-zero/],
      [{ upAxis: zero }, /world driver aim upAxis must be non-zero/],
      [{ worldUp: zero }, /world driver aim worldUp must be non-zero/],
    ] as [Partial<IAutoMovieAimDriver>, RegExp][])
      assert.throws(() => applyAim(aim(change), new Map(), new Map(), new Map()), message);
    for (const [change, message] of [
      [{ owner: "x" }, /world driver aim owner node "x" was not provided/],
      [{ target: "x" }, /world driver aim target node "x" was not provided/],
    ] as [Partial<IAutoMovieAimDriver>, RegExp][])
      assert.throws(() => applyAim(aim(change), scene([1, 0, 0]), new Map(), new Map()), message);
    assert.throws(
      () => applyAim(aim({}), scene([1, 0, 0]), new Map(), new Map([["o", ["c"]]])),
      /world driver descendant local transform node "c" was not provided/,
    );
  });
});

function aim(change: Partial<IAutoMovieAimDriver>): IAutoMovieAimDriver {
  return {
    type: "aim",
    owner: "o",
    target: "t",
    aimAxis: { x: 0, y: 0, z: -1 },
    upAxis: { x: 0, y: 1, z: 0 },
    worldUp: { x: 0, y: 1, z: 0 },
    influence: 1,
    ...change,
  };
}

function scene(target: number[]): Map<string, number[]> {
  return new Map([
    ["o", translationMatrix(0, 0, 0)],
    ["t", translationMatrix(target[0]!, target[1]!, target[2]!)],
  ]);
}

function vector(v: number[]): { x: number; y: number; z: number } {
  return { x: v[0]!, y: v[1]!, z: v[2]! };
}

function local(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A local direction carried by the column-major basis of a world matrix. */
function turn(m: number[], v: number[]): number[] {
  return [0, 1, 2].map((row) => m[row]! * v[0]! + m[4 + row]! * v[1]! + m[8 + row]! * v[2]!);
}

function assertClose(actual: number[], expected: number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) =>
    assert.ok(Math.abs(actual[i]! - value) <= tolerance, `${i}: ${actual[i]} vs ${value}`),
  );
}
