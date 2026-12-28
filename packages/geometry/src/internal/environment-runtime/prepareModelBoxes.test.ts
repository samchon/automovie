import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";
import { prepareModelBoxes } from "./prepareModelBoxes";

const FRAME = { rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

/** A crate of two boxes whose measure tells `hear` each time. */
function crate(id: string, width: number, hear: () => void): IEnvironmentInput.IModel {
  const part = (name: string, x: number) => ({
    id: name, name: null, material: null, attachedBone: null,
    transform: { ...FRAME, get translation() { hear(); return { x, y: 0.5, z: 0 }; } },
    geometry: { type: "primitive", shape: { type: "box", width, height: 1, depth: 1 } },
  }) as unknown as IAutoMovieModelPart;
  return { publication: { key: id, model: { id, name: id, surfaces: {}, material: "wood" } },
    scene: { id, name: null, parts: [part("a", 0), part("b", 1)], materials: [] },
    fixed: [], joints: [], laws: [], solids: {} } as unknown as IEnvironmentInput.IModel;
}

test("a layout measures the parts of a model once, however often it places the model", (): void => {
  const placed = (count: number, distinct: number) => {
    let reads: number = 0;
    const crates = Array.from({ length: distinct }, (_, i) => crate("crate" + i, 1 + i, () => { ++reads; }));
    const models: IEnvironmentInput["models"] = { next: new Map() };
    const entries = Array.from({ length: count }, (_, i) => {
      const model = crates[i % distinct]!;
      const ref = { type: "reference", target: "model", id: model.publication.model.id } as const;
      pathNode(models, placedModelPath("place" + i, ref)).value = model;
      return { type: "place", id: "place" + i, place: { offset: { x: 10 * i, y: 0, z: 0 } }, content: { type: "object", model: ref } } as const;
    });
    const { layout } = environmentLayout({ source: { type: "environment", id: "yard", entries }, scope: [], models },
      digestTestContent, (fault) => assert.fail(fault.message));
    for (const [i, { bounds }] of layout.placements.entries()) {
      const half: number = (1 + i % distinct) / 2;
      assert.deepEqual([bounds!.min.x, bounds!.max.x], [10 * i - half, 10 * i + 1 + half]);
    }
    return reads;
  };
  const one: number = placed(1, 1);
  assert.equal(placed(10, 1), one);
  assert.equal(placed(20, 1), one);
  // Each other model is measured for itself.
  assert.equal(placed(10, 2), 2 * one);
});

test("the box of a model is that about its parts, and one that draws nothing has none", (): void => {
  const { boxOf, extent } = prepareModelBoxes();
  const model = crate("crate", 1, () => {});
  assert.deepEqual(extent(model), { min: { x: -0.5, y: 0, z: -0.5 }, max: { x: 1.5, y: 1, z: 0.5 } });
  assert.deepEqual(boxOf(model.scene.parts[1]!), { min: { x: 0.5, y: 0, z: -0.5 }, max: { x: 1.5, y: 1, z: 0.5 } });
  assert.throws(() => extent({ ...model, scene: { ...model.scene, parts: [] } }), /No model parts/);
});
