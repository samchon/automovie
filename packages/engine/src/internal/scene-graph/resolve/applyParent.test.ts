import type { IAutoMovieParentDriver, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { applyParent } from "./applyParent";

// Column-major frames. The parent turns +X to -Z (a quarter turn about +Y),
// scales by 2 and sits at (10, 0, 0); the owner is unturned, scaled by 3, at (3, 4, 5).
const PARENT: number[] = [0, 0, -2, 0, 0, 2, 0, 0, 2, 0, 0, 0, 10, 0, 0, 1];
const OWNER: number[] = [3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 3, 4, 5, 1];

describe("applyParent", () => {
  test("takes exactly the flagged parent components", () => {
    for (const [flags, expected] of [
      [[true, true, true], PARENT],
      [[false, false, false], OWNER],
      [[true, false, false], [3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 10, 0, 0, 1]],
      [[false, true, false], [0, 0, -3, 0, 0, 3, 0, 0, 3, 0, 0, 0, 3, 4, 5, 1]],
      [[false, false, true], [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 3, 4, 5, 1]],
    ] as [boolean[], number[]][]) {
      const world = new Map([["o", OWNER], ["p", PARENT]]);
      applyParent(driver(flags), world, new Map(), new Map());
      assertClose(world.get("o")!, expected, 1e-12);
      assert.equal(world.get("p"), PARENT);
    }
  });

  test("recomposes the owner subtree in its new frame", () => {
    const world = new Map([["o", OWNER], ["p", PARENT]]);
    applyParent(
      driver([true, true, true]),
      world,
      new Map([["c", local(1, 0, 0)]]),
      new Map([["o", ["c"]]]),
    );
    assertClose(world.get("c")!.slice(12, 15), [10, 0, -2], 1e-12);
  });

  test("refuses a missing owner or parent", () => {
    assert.throws(
      () => applyParent(driver([true, false, false]), new Map([["p", PARENT]]), new Map(), new Map()),
      /world driver parent owner node "o" was not provided/,
    );
    assert.throws(
      () => applyParent(driver([true, false, false]), new Map([["o", OWNER]]), new Map(), new Map()),
      /world driver parent parent node "p" was not provided/,
    );
  });
});

function driver([translation, rotation, scale]: boolean[]): IAutoMovieParentDriver {
  return {
    type: "parent",
    owner: "o",
    parent: "p",
    translation: translation!,
    rotation: rotation!,
    scale: scale!,
  };
}

function local(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function assertClose(actual: number[], expected: number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) =>
    assert.ok(Math.abs(actual[i]! - value) <= tolerance, `${i}: ${actual[i]} vs ${value}`),
  );
}
