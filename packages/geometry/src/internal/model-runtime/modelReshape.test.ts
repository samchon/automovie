import { nclose } from "@automovie/config";
import type { IAutoMovieCompiledModel, IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { digestTestContent } from "../test/model/digestTestContent";
import { assembleModel } from "./assembleModel";
import { modelReshape } from "./modelReshape";

/** A pot on the floor, hollow unless stated, with a site on its lip. */
function pot(height: number, radius: number, given: { mass?: number; segments?: number; lip?: string; solid?: true } = {}): IAutoMovieCompiledModel {
  return assembleModel({
    id: `pot-${height}-${radius}`, family: "pot", name: "pot", stands: true, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "wall", shape: { type: "tube", segments: given.segments ?? 8, stations: [
      { y: 0, outer: radius, ...(given.solid ? {} : { inner: radius - 0.01 }) },
      { y: height, outer: radius, ...(given.solid ? {} : { inner: radius - 0.01 }) },
    ] } }],
    connections: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    sites: [{ id: given.lip ?? "lip", kind: "surface", at: { part: null, offset: { x: radius, y: height } }, width: radius }],
    physics: { mass: given.mass ?? 2, material: "composite" },
  }, (shape: IAutoMovieModelShape, physical: boolean) => {
    const result = modelForms({ shape, physical });
    assert.ok(result.success);
    return result.value;
  }, digestTestContent).model;
}

test("a pot passes from shape to shape, its lip and its wall together", (): void => {
  const shapes = [pot(0.1, 0.1), pot(0.3, 0.06), pot(0.3, 0.12)];
  const { parts, at } = modelReshape(shapes);
  const geometry = parts[0]!.geometry;
  assert.ok(geometry.type === "mesh");
  const { positions, targets } = geometry.mesh;
  assert.equal(targets!.length, 2);
  const base = parts[0]!.transform!.translation.y;

  /** The highest vertex and the widest one at a place, as the weights draw them. */
  function extent(weights: readonly number[]): { top: number; radius: number } {
    let top = 0;
    let radius = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => positions[i + k]! +
        weights.reduce((sum, w, t) => sum + w * targets![t]!.positions[i + k]!, 0)) as [number, number, number];
      top = Math.max(top, base + y);
      radius = Math.max(radius, Math.hypot(x, z));
    }
    return { top, radius };
  }

  for (const [place, height, radius] of [[0, 0.1, 0.1], [0.5, 0.2, 0.08], [1, 0.3, 0.06], [1.5, 0.3, 0.09], [2, 0.3, 0.12]] as const) {
    const { weights, affordances } = at(place);
    const drawn = extent(weights);
    assert.ok(nclose(drawn.top, height, 1e-12) && nclose(drawn.radius, radius, 1e-12), `${place}`);
    const lip = affordances[0]!;
    assert.ok(nclose(lip.frame.translation.y, height, 1e-12) && nclose(lip.frame.translation.x, radius, 1e-12));
    assert.ok(nclose(lip.width!, radius, 1e-12));
  }
  assert.throws(() => at(2.1));
});

test("a later shape is the same thing: its mass, vertices, parts and sites", (): void => {
  const first = pot(0.1, 0.1);
  assert.throws(() => modelReshape([first]));
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { mass: 3 })]), /weighs/);
  // Each sector of a wall is a part of its own, so more sectors are other parts. A solid is one part.
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { segments: 12 })]), /other parts/);
  assert.throws(() => modelReshape([pot(0.1, 0.1, { solid: true }), pot(0.2, 0.1, { solid: true, segments: 12 })]),
    /other vertices/);
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { lip: "rim" })]), /sites/);
});
