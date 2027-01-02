import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const tube: IAutoMovieGarmentDeclaration = {
  type: "garment",
  id: "tube",
  name: "tube",
  density: 0.3,
  spacing: 0.06,
  pieces: Array.from({ length: 2 }, (_, index) => ({
    id: `panel${index}`,
    grain: { x: 0, y: 1 },
    runs: [
      { id: "foot", from: { x: 0, y: 0 }, allowance: 0, opening: "mouth" },
      { id: "right", from: { x: 0.1, y: 0 }, allowance: 0 },
      { id: "head", from: { x: 0.1, y: 0.2 }, allowance: 0, opening: "head" },
      { id: "left", from: { x: 0, y: 0.2 }, allowance: 0 },
    ],
  })),
  seams: Array.from({ length: 2 }, (_, index) => ({
    id: `seam${index}`,
    a: [{ panel: `panel${index}`, edge: "right", from: 0, to: 1 }],
    b: [{ panel: `panel${(index + 1) % 2}`, edge: "left", from: 1, to: 0 }],
  })),
  sites: [{ type: "socket", id: "in", depth: 0.2, at: { type: "opening", opening: "mouth" } }],
};

describe("AutoMovieKinematicsRigMaking.garment mouth — pure-animator exclusion", (): void => {
  test("refuses cloth-sheet rig making cleanly without running cloth dynamics", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(tube, { type: "cut" });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const result = AutoMovieKinematicsRigMaking.garment("tube", cut.value);
      assert.equal(result.success, false);
      assert.ok(result.errors.some(({ kind }) => kind === "unsupported"));
    } finally {
      compiler.close();
    }
  });
});
