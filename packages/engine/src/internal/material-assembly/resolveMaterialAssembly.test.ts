import type { IAutoMovieMaterialAssembly, IAutoMovieMaterialLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { resolveMaterialAssembly } from "./resolveMaterialAssembly";

function layer(id: string, thickness: number, finish: boolean = false, wrapsOpening: boolean = false, role: string = id): IAutoMovieMaterialLayer {
  return { id, role, substance: "solid", thickness, material: "brick", finish, wrapsOpening };
}

void test("lays the layers from the offset along the sense with cumulative endpoints", (): void => {
  const resolved = resolveMaterialAssembly({ assembly: {
    id: "wall", axis: "x", sense: "negative", offset: 2, faces: { first: "exposed", last: "exposed" },
    layers: [layer("paint", 0.25, true), layer("core", 1), layer("render", 0.5, true)],
  } });
  assert.equal(resolved.total, 1.75);
  assert.equal(resolved.start, 2);
  assert.equal(resolved.end, 0.25);
  assert.deepEqual(resolved.extent, { min: 0.25, max: 2 });
  assert.deepEqual(resolved.layers.map((l) => [l.id, l.start, l.end, l.center]), [
    ["paint", 2, 1.75, 1.875],
    ["core", 1.75, 0.75, 1.25],
    ["render", 0.75, 0.25, 0.5],
  ]);
});

void test("throws with the first violation of an invalid assembly", (): void => {
  const invalid: IAutoMovieMaterialAssembly = {
    id: "slab", axis: "y", sense: "positive", offset: 0, faces: { first: "exposed", last: "exposed" }, layers: [],
  };
  assert.throws(() => resolveMaterialAssembly({ assembly: invalid }), /material assembly "slab" is invalid at \$input\.layers: a material assembly needs at least one layer/);
});

void test("places a zero-thickness membrane on one plane without advancing the cursor", (): void => {
  const resolved = resolveMaterialAssembly({ assembly: {
    id: "wet", axis: "z", sense: "positive", offset: 0, faces: { first: "exposed", last: "exposed" },
    layers: [layer("render", 0.25, true), { ...layer("barrier", 0), substance: "membrane" }, layer("board", 0.5, true)],
  }, host: { thickness: 0.75 } });
  assert.deepEqual(resolved.layers[1]!.start, 0.25);
  assert.deepEqual(resolved.layers[1]!.end, 0.25);
  assert.deepEqual(resolved.layers[1]!.center, 0.25);
  assert.deepEqual(resolved.layers[2]!.start, 0.25);
  assert.equal(resolved.total, 0.75);
});

void test("refuses a host thickness off the summed layers and an unresolved substance", (): void => {
  const wall: IAutoMovieMaterialAssembly = {
    id: "wet", axis: "z", sense: "positive", offset: 0, faces: { first: "exposed", last: "exposed" },
    layers: [layer("render", 0.25, true), layer("board", 0.5, true)],
  };
  assert.throws(() => resolveMaterialAssembly({ assembly: wall, host: { thickness: 0.751 } }), /"wet" is invalid at \$input\.layers: layer thicknesses must sum to the host thickness 0\.751 m/);
  assert.throws(() => resolveMaterialAssembly({ assembly: wall, substances: [] }), /"wet" is invalid at \$input\.layers\[0\]\.material: material layer substance "brick" does not resolve/);
});
