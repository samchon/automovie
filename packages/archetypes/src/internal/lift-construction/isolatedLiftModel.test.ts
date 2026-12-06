import type { IAutoMovieAffordance, IAutoMovieModel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { isolatedLiftModel } from "./isolatedLiftModel";

const CAR: IAutoMovieModel = {
  id: "car",
  name: "car",
  origin: "generated",
  parts: [],
  skeleton: null,
  body: null,
  materials: [
    { id: "steel", name: null, baseColor: { r: 0.5, g: 0.5, b: 0.5, a: null, hex: null }, metallic: 1, roughness: 0.4, emissive: null, opacity: 1, baseColorTexture: null },
  ],
  asset: null,
};

test("keeps the car's materials on a static metal subset without affordances", (): void => {
  const model = isolatedLiftModel(CAR, "lift/landing", []);
  assert.equal(model.id, "lift/landing");
  assert.equal(model.name, null);
  assert.equal(model.acoustic, "metal");
  assert.equal(model.body, null);
  assert.equal(model.materials, CAR.materials);
  assert.equal("affordances" in model, false);
});

test("carries only the given affordances", (): void => {
  const floor: IAutoMovieAffordance = {
    id: "floor",
    kind: "surface",
    extent: null,
    frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
  };
  assert.deepEqual(isolatedLiftModel(CAR, "lift/cab", [], [floor]).affordances, [floor]);
});
