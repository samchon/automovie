import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addBuildingElement } from "./addBuildingElement";
import { BUILDING_ROOT } from "./BUILDING_ROOT";
import { buildingFrame } from "./buildingFrame";
import { buildingModel } from "./buildingModel";
import type { IBuildingAssembly } from "./IBuildingAssembly";

function assembly(): IBuildingAssembly {
  return {
    environment: {
      id: "house",
      version: 1,
      units: "meter",
      buildings: [],
      models: [],
      modelReferences: [],
      elements: [],
      spaces: [],
      surfaces: [],
      walkable: [],
      boundaries: [],
      openings: [],
      connectors: [],
    },
    anchors: {},
    props: [],
    clips: [],
  };
}

test("stores the model and places it as an element under the building root", (): void => {
  const target: IBuildingAssembly = assembly();
  const model = buildingModel("house/ground/wall/a", "wall", { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }, "#ffffff");
  const transform = buildingFrame({ x: 1, y: 0, z: 2 });
  addBuildingElement(target, "ground/wall/a", "wall", "ground/hall", transform, model);
  assert.deepEqual(target.environment.models, [model]);
  assert.deepEqual(target.environment.elements, [
    { id: "ground/wall/a", kind: "wall", space: "ground/hall", transform, model: "house/ground/wall/a", parent: BUILDING_ROOT },
  ]);
});

test("keeps a null space for an element outside any room", (): void => {
  const target: IBuildingAssembly = assembly();
  const model = buildingModel("house/joint", "wall joint", { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }, "#ffffff");
  addBuildingElement(target, "joint", "wall joint", null, buildingFrame({ x: 0, y: 0, z: 0 }), model);
  assert.equal(target.environment.elements[0]?.space, null);
});
