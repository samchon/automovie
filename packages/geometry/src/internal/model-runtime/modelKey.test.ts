import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieModelShape,
  IAutoMoviePhysicalHullFaces,
} from "@automovie/interface";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { modelKey } from "./modelKey";

const BASE: IModelInput = {
  id: "keyed", family: "keyed", name: "keyed", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], joints: [], sites: [], materials: [], images: [], fragments: [], lines: [],
  physics: { mass: 2, material: "steel" },
};

/** A prism of twelve sides, whose hull and drawing are each named by their own digest. */
const PRISM: IAutoMovieModelShape = { type: "extrusion", depth: 0.5, outer: Array.from({ length: 12 }, (_, i) =>
  ({ x: [1, 2, 3, 4, 4.5, 4, 3, 2, 1, 0, -0.5, 0][i]!, y: [0, 0, 0.2, 1, 2, 3, 3.8, 4, 4, 3, 2, 1][i]! })) };
const prism: IModelRecord = assembleTestModel({ ...BASE, parts: [{ id: "prism", shape: PRISM }] });

/** The same object, whose fields tell when they are read. */
function watched<Value extends object>(value: Value, reads: string[]): Value {
  return Object.defineProperties({}, Object.fromEntries(Object.keys(value).map((name) => [name, {
    enumerable: true, get: (): unknown => { reads.push(name); return value[name as keyof Value]; },
  }]))) as Value;
}

/** A record of parts that show the given meshes. */
function showing(meshes: readonly IAutoMovieMesh[]): IModelRecord {
  const parts: IAutoMovieModelPart[] = meshes.map((mesh, i) =>
    ({ ...prism.model.parts[0]!, id: `panel${i}`, geometry: { type: "mesh", mesh } }));
  return { ...prism, model: { ...prism.model, parts }, scene: { ...prism.scene, parts } };
}

test("a mesh that several parts show is written once, under the key of parts that each hold their own", (): void => {
  const mesh = (): IAutoMovieMesh => ({
    positions: Array.from({ length: 300 }, (_, i) => i / 8), normals: null, uvs: null, indices: null, skin: null,
  });
  const reads: string[] = [];
  const shared: IAutoMovieMesh = watched(mesh(), reads);
  const key: string = modelKey(showing([shared, shared, shared, shared]));
  assert.equal(reads.filter((name) => name === "positions").length, 1);
  assert.equal(key, modelKey(showing([mesh(), mesh(), mesh(), mesh()])));
  assert.notEqual(key, modelKey(showing([mesh(), mesh(), mesh()])));
});

test("a hull is written once by its faces, and the tables that follow from them are not built", (): void => {
  const cell = prism.model.cells.get("prism")!;
  const [solid] = prism.solids.prism!;
  assert.ok(solid?.kind === "hull");
  const holding = (hull: IAutoMoviePhysicalHullFaces.IHull): IModelRecord => ({
    ...prism,
    model: { ...prism.model, cells: new Map([["prism", { ...cell, hull }]]) },
    solids: { prism: [{ ...solid, hull }] },
  });
  const reads: string[] = [];
  const key: string = modelKey(holding(watched({ ...cell.hull, flat: cell.hull.flat, edges: cell.hull.edges }, reads)));
  assert.equal(reads.filter((name) => name === "faces").length, 1);
  assert.deepEqual(reads.filter((name) => name === "flat" || name === "edges"), []);
  assert.equal(key, modelKey(holding(cell.hull)));
  assert.notEqual(key, modelKey(holding({ ...cell.hull, faces: cell.hull.faces.slice(1) })));
});

test("a key follows the closed surface of a cell and the shapes a part is formed into", (): void => {
  const cell = prism.model.cells.get("prism")!;
  const { mesh } = cell.geometry;
  const moved = { ...cell, geometry: { ...cell.geometry, mesh: { ...mesh, positions: Array.from(mesh.positions, (v) => v + 0.01) } } };
  assert.notEqual(modelKey({ ...prism, model: { ...prism.model, cells: new Map([["prism", moved]]) } }), modelKey(prism));

  const roll = (outer: number): IAutoMovieModelShape => ({ type: "tube", segments: 8,
    stations: [{ y: 0, outer, inner: 0.02 }, { y: 0.05, outer, inner: 0.02 }] });
  const formed = (outer: number): string => modelKey(assembleTestModel({
    ...BASE, physics: null, parts: [{ id: "roll", shape: roll(0.08) }],
    formings: [{ id: "wind", part: "roll", by: { of: "u" }, rows: [{ at: 0 }, { at: 1, shape: roll(outer) }] }],
  }));
  assert.equal(formed(0.05), formed(0.05));
  assert.notEqual(formed(0.05), formed(0.03));
});
