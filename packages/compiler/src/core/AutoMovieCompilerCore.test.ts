import type { IAutoMoviePartLeaf, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompilerCore } from "./index";

// Fail at the external package boundary on any runtime import, including
// one made through a barrel before a compiler is constructed.
vi.mock("@automovie/human", () => {
  throw new Error("The general compiler entry loaded the Human package");
});

test("a supplied surface can be dressed without loading Human", () => {
  using compiler = new AutoMovieCompilerCore();
  const result = compiler.model.product({
    type: "dressing", id: "fit", layers: [],
    wearer: {
      type: "surface",
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1],
      indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
      joints: {},
    },
  }, { type: "fittedLayers" });
  assert.ok(result.success);
  assert.deepEqual(result.value.layers, []);
});

test("an articulated part surface supplies the dressing without loading Human", () => {
  const block: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      weight: { type: "measured", kg: 1 },
      color: "#808080", roughness: 0.5,
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
  };
  const body: IAutoMoviePartModel = {
    type: "part-model", id: "mannequin",
    root: { part: {
      type: "assembly", base: "post", wearerSurface: "leaf",
      uses: { post: { part: block }, leaf: { part: block } },
      joins: {
        pin: {
          type: "hinge", from: { use: "post", name: "top" },
          to: { use: "leaf", name: "base" }, range: [0, 90],
        },
      },
    } },
  };
  using compiler = new AutoMovieCompilerCore();
  assert.ok(compiler.add(body).success);
  const wearer = { type: "reference", target: "part-model", id: body.id } as const;
  const resolved = compiler.model.product(wearer, { type: "wearer", draw: true });
  assert.ok(resolved.success && resolved.value.drawing);
  assert.ok(resolved.value.positions.length > 0);
  const result = compiler.model.product({
    type: "dressing", id: "fit", wearer, layers: [],
  }, { type: "fittedLayers" });
  assert.ok(result.success);
  assert.deepEqual(result.value.layers, []);
});
