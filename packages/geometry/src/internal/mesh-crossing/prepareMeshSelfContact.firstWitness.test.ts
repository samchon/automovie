import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareMeshSelfContact } from "./prepareMeshSelfContact";

/** Two independent strict crossing pairs, the second one metre away in x. */
function pairs(): IAutoMovieMesh {
  const flat = (x: number): number[] => [x, 0, 0, x + 1, 0, 0, x, 1, 0];
  const upright = (x: number): number[] => [
    x + 0.25, 0.25, -1, x + 0.25, 0.25, 1, x + 0.75, 0.25, 1,
  ];
  return {
    positions: [...flat(0), ...upright(0), ...flat(2), ...upright(2)],
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    normals: null, uvs: null, skin: null,
  };
}

describe("prepareMeshSelfContact first witness through local edits and refits", (): void => {
  test("keeps the exact first crossing and ordered list through edits, refit and fresh rebuild", (): void => {
    const mesh: IAutoMovieMesh = pairs();
    const rest: number[] = Array.from(mesh.positions);
    const measure = prepareMeshSelfContact(mesh);
    const fresh: (pose: readonly number[]) => typeof measure = (pose: readonly number[]) =>
      prepareMeshSelfContact({ ...mesh, positions: Array.from(pose) });
    const check = (pose: readonly number[], label: string): void => {
      const census = measure(pose);
      const rebuilt = fresh(pose)(pose);
      assert.deepEqual(census, rebuilt, `${label} census`);
      const first = measure(pose, undefined, true);
      const rebuiltFirst = fresh(pose)(pose, undefined, true);
      assert.deepEqual(first, rebuiltFirst, `${label} first`);
      assert.equal(first.crossings.length, 1, `${label} first count`);
      assert.ok(census.crossings.some((c) =>
        c.triangle === first.crossings[0]!.triangle && c.other === first.crossings[0]!.other), `${label} membership`);
    };
    check(rest, "rest");
    // Lift only the first pair's upright triangle away from its flat partner.
    const lifted: number[] = rest.slice();
    for (let k = 3 * 3; k < 3 * 6; ++k) lifted[k] = lifted[k]! + 2;
    check(lifted, "one pair lifted");
    // Rotate the second pair about its own centre so its bounds change locally.
    const turned: number[] = rest.slice();
    for (let k = 9; k < 12; ++k) {
      const x: number = turned[3 * k]! - 2.5;
      const z: number = turned[3 * k + 2]!;
      turned[3 * k] = 2.5 + x * Math.SQRT1_2 - z * Math.SQRT1_2;
      turned[3 * k + 2] = x * Math.SQRT1_2 + z * Math.SQRT1_2;
    }
    check(turned, "one pair turned");
    check(rest, "undo");
    check(lifted, "redo");
  });
});
