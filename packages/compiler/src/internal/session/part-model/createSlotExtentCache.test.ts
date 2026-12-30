import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createSlotExtentCache } from "./createSlotExtentCache";

const box: IAutoMoviePart = {
  type: "leaf",
  ports: {},
  element: { shape: { type: "box", width: 1, height: 1, depth: 2 }, weight: { type: "measured", kg: 1 } },
};

test.each([
  { scale: 1, y: 2e-10 },
  { scale: 1, y: 2e-13 },
  { scale: 2, y: 0 },
])("slot findings match isolated placements in both orders for scale $scale and quaternion Y $y", ({ scale, y }) => {
  const normal = { name: "straight", scale: 1, y: 0 };
  const changed = { name: "changed", scale, y };
  const check = (items: readonly (typeof normal)[]) => {
    using compiler = new AutoMovieCompiler();
    const result = compiler.environment.compile({
      type: "environment", id: "room", entries: [],
      space: {
        type: "space", id: "inside",
        places: items.map((item, index) => ({
          name: item.name,
          frame: { xyz: [4 * index, 0, 0], xyzw: [0, item.y, 0, 1] },
          use: { part: box, scale: item.scale, slot: { demand: { maxSize: { x: 1 } } } },
        })),
      },
    });
    assert.equal(result.value?.placements.length, items.length);
    return result.success ? [] : result.errors.map((error) => [error.kind, error.path]);
  };
  const fault = (index: number) => [["range", `$.space.places[${index}].use.slot.demand.maxSize.x`]];
  assert.deepEqual(
    [check([normal]), check([changed]), check([normal, changed]), check([changed, normal])],
    [[], fault(0), fault(1), fault(0)],
  );
});

test("shared geometry keeps distinct part transforms and reuses opposite quaternion signs", () => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "box", root: { part: box } });
  assert.ok(made.success);
  const compiled = made.value;
  const at = (x: number, scale: number) => ({
    ...compiled,
    scene: {
      ...compiled.scene,
      parts: compiled.scene.parts.map((part) => ({
        ...part,
        transform: {
          translation: { x, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: scale, y: 1, z: 1 },
        },
      })),
    },
  });
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const inputs = [at(0, 1), at(0, 2), at(2e-10, 1)];
  const isolated = inputs.map((input) => AutoMovieGeometryModel.restExtent(input.scene.parts));
  for (const order of [[0, 1, 2], [2, 1, 0]]) {
    const measure = createSlotExtentCache();
    const extents = order.map((i) => measure(inputs[i]!, identity));
    assert.deepEqual(extents, order.map((i) => isolated[i]));
    assert.equal(measure(inputs[order[0]!]!, { ...identity, w: -1 }), extents[0]);
  }
});
