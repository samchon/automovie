import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { merged } from "./merged";
import { placeForm } from "./placeForm";

const part = (id: string, x: number): IAutoMovieModelPart => ({
  id,
  name: null,
  geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
  material: null,
  attachedBone: null,
  transform: { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
});
const model = (parts: IAutoMovieModelPart[]): IAutoMovieModel => ({
  id: "pair",
  name: null,
  origin: "generated",
  parts,
  body: null,
  materials: [],
  asset: null,
});
// Two unit cubes centred at x = -2 and x = +2, with the gap between them empty.
const TWO: IAutoMovieModel = model([part("left", -2), part("right", 2)]);

describe("merged", (): void => {
  test("places every part and joins their triangles into one unwelded form", (): void => {
    const form = merged(placeForm(TWO));
    // Each flat-shaded cube carries 24 corners and 12 triangles.
    assert.equal(form.positions.length, 48 * 3);
    assert.equal(form.indices!.length, 72);
    assert.equal(Math.min(...form.indices!.slice(36)), 24);
    const xs: number[] = Array.from(form.positions).filter((_: number, at: number): boolean => at % 3 === 0);
    assert.deepEqual([Math.min(...xs), Math.max(...xs)], [-2.5, 2.5]);
    assert.deepEqual([form.normals, form.uvs, form.skin], [null, null, null]);
  });
});
