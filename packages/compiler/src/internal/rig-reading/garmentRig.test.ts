import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const bag: IAutoMovieGarmentDeclaration = {
  type: "garment",
  id: "bag",
  name: "bag",
  density: 0.3,
  spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: { translation: { x: 0, y: 0, z: 0 }, turn: { y: 0 } },
    runs: [
      { id: "mouth", from: { x: 0.15, y: 0 }, allowance: 0, opening: "mouth" },
      { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
      { id: "floor", from: { x: -0.15, y: -0.2 }, allowance: 0 },
      { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["floor", "floor"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
};

describe("AutoMovieKinematicsRigMaking.garment — pure-animator exclusion", (): void => {
  test("rejects excluded cloth-sheet dynamics rig construction with an unsupported finding", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const made = compiler.model.product(bag, { type: "cut" });
      assert.ok(made.success, made.success ? "" : JSON.stringify(made.errors));
      const result = AutoMovieKinematicsRigMaking.garment("bag", made.value);
      assert.equal(result.success, false);
      assert.ok(result.errors.some(({ kind }) => kind === "unsupported"));
    } finally {
      compiler.close();
    }
  });
});
