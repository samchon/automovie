import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { exposedFaces } from "./exposedFaces";
import { modelForms } from "./modelForms";

function box(x0: number, x1: number): IModelForm {
  const points: IAutoMovieVector3[] = [];
  for (const x of [x0, x1])
    for (const y of [0, 1])
      for (const z of [0, 1]) points.push({ x, y, z });
  return convexForm(points);
}

describe("exposedFaces", (): void => {
  test("cancels opposite shared faces of adjacent convex cells without a finding", (): void => {
    const told: string[] = [];
    const faces = exposedFaces([box(0, 1), box(1, 2)], undefined, (reason) =>
      told.push(reason),
    );
    assert.deepEqual(told, []);
    // Two unit cubes share one pair of opposing faces: 6 + 6 - 2 = 10 exposed faces.
    assert.equal(faces.length, 10);
  });

  test("keeps mesh faces of a non-convex form as exposed and reports a finding", (): void => {
    const built = modelForms({
      shape: {
        type: "sheet",
        outline: [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
          { x: 2, y: 1 },
          { x: 0, y: 1 },
        ],
      },
      physical: false,
    });
    assert.ok(built.success);
    assert.equal(built.value[0]!.cell, undefined);
    const told: string[] = [];
    const faces = exposedFaces(
      built.value,
      undefined,
      (reason) => told.push(reason),
    );
    assert.ok(faces.length >= 2);
    assert.equal(told.length, 1);
    assert.match(told[0]!, /without convex cells/);
  });

  test("keeps coinciding faces with the same orientation as exposed and reports a finding", (): void => {
    const a: IModelForm = box(0, 1);
    const b: IModelForm = { ...box(0, 1), frame: identity() };
    const told: string[] = [];
    const faces = exposedFaces([a, b], undefined, (reason) => told.push(reason));
    // Identical boxes share all six faces with identical outward normals; all 12 stay exposed.
    assert.equal(faces.length, 12);
    assert.equal(told.length, 1);
    assert.match(told[0]!, /same orientation/);
  });
});
