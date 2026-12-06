import type { IAutoMovieGeometry } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingModel } from "./buildingModel";

const BOX: IAutoMovieGeometry = { type: "primitive", shape: { type: "box", width: 1, height: 2, depth: 3 } };

test("wraps the geometry as one solid part with a rough nonmetallic opaque finish", (): void => {
  const model = buildingModel("house/wall", "wall", BOX, "#ffffff");
  assert.equal(model.id, "house/wall");
  assert.equal(model.name, "wall");
  assert.equal(model.origin, "generated");
  assert.equal(model.skeleton, null);
  assert.equal(model.body, null);
  assert.equal(model.asset, null);
  assert.equal(model.parts.length, 1);
  assert.equal(model.parts[0]?.geometry, BOX);
  assert.equal(model.parts[0]?.material, "finish");
  assert.equal(model.parts[0]?.transform, null);
  const [finish] = model.materials;
  assert.equal(finish?.id, "finish");
  assert.equal(finish?.metallic, 0);
  assert.equal(finish?.roughness, 1);
  assert.equal(finish?.opacity, 1);
});

test("converts the swatch's sRGB extremes to linear black and white", (): void => {
  const white = buildingModel("a", "a", BOX, "#ffffff").materials[0]?.baseColor;
  const black = buildingModel("b", "b", BOX, "#000000").materials[0]?.baseColor;
  assert.deepEqual([white?.r, white?.g, white?.b], [1, 1, 1]);
  assert.deepEqual([black?.r, black?.g, black?.b], [0, 0, 0]);
});
