import assert from "node:assert/strict";
import type { IAutoMovieMesh } from "@automovie/interface";
import { test } from "vitest";

import type { HumanContactPieceVisitor } from "./HumanContactPieceVisitor";
import { prepareHumanContactParity } from "./prepareHumanContactParity";

test("contact parity requires every drawn source of every skinned part on each pose", (): void => {
  const bodyMesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 2, 2, 2],
    indices: [0, 1, 2, 1, 3, 2],
    normals: null,
    uvs: null,
    skin: null,
  };
  const tongue: IAutoMovieMesh = {
    ...bodyMesh,
    positions: [0, 0, 1, 1, 0, 1, 0, 1, 1],
    indices: null,
  };
  const compare: ReturnType<typeof prepareHumanContactParity> =
    prepareHumanContactParity({
      bodyMesh,
      mouthMeshes: [
        {
          name: "mouth.tongue",
          bone: "jaw",
          material: "human.tongue",
          mesh: tongue,
        },
      ],
    });
  function sample(corners: number[], draw: number | null): string {
    return compare(
      "pose",
      (part: string): ArrayLike<number> =>
        part === "body" ? bodyMesh.positions : tongue.positions,
      (visit: HumanContactPieceVisitor): void => {
        for (const indices of [[0, 1, 2], corners])
          visit(
            "body",
            Int32Array.from(indices),
            Float32Array.from(
              indices.flatMap((v: number): number[] =>
                Array.from(bodyMesh.positions.slice(3 * v, 3 * v + 3)),
              ),
            ),
          );
        if (draw !== null) {
          const actual: Float32Array = Float32Array.from(tongue.positions);
          actual[0] = draw;
          visit("mouth.tongue", undefined, actual);
        }
      },
    ).code;
  }
  assert.equal(sample([1, 3, 2], 0), "aligned");
  assert.equal(sample([1, 1, 2], 0), "incomplete");
  assert.equal(sample([1, 3, 2], 2e-6), "mismatch");
  assert.equal(sample([1, 5, 2], 0), "incomplete");
  assert.equal(sample([1, 3, 2], null), "incomplete");
});

test("nested comparisons cannot supply a missing vertex of the caller", () => {
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const compare = prepareHumanContactParity({
    bodyMesh: { positions, indices: [0, 1, 2], normals: null, uvs: null, skin: null },
    mouthMeshes: [],
  });
  function draw(visit: HumanContactPieceVisitor, ...ids: number[]): void {
    visit("body", Int32Array.from(ids), Float32Array.from(
      ids.flatMap((v) => positions.slice(3 * v, 3 * v + 3)),
    ));
  }
  const read = (): number[] => positions;
  const outer = compare("outer", read, (visit) => {
    draw(visit, 0);
    assert.equal(compare("inner", read, (next) => draw(next, 1)).code, "incomplete");
    draw(visit, 0, 2);
  });
  assert.equal(outer.code, "incomplete");
  assert.match(outer.message, /covered 2 of 3/u);
  assert.throws(() => compare("failed", read, (visit) => {
    draw(visit, 0, 1);
    throw new Error("reading failed");
  }), /reading failed/u);
  assert.equal(compare("next", read, (visit) => draw(visit, 2, 1, 1, 0)).code, "aligned");
});
