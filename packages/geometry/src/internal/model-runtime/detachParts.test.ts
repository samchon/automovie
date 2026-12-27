import type { IAutoMovieCompiledModel, IAutoMovieMesh, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { convexCell } from "../model-form/convexCell";
import { detachParts } from "./detachParts";

const TRIANGLE: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];

function draw(positions: IAutoMovieMesh["positions"]): IAutoMovieModelPart["geometry"] {
  return { type: "mesh", mesh: { positions, normals: null, uvs: null, indices: null, skin: null } };
}

function part(id: string, geometry: IAutoMovieModelPart["geometry"]): IAutoMovieModelPart {
  return {
    id, geometry, material: "wood", attachedBone: null,
    transform: { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  } as IAutoMovieModelPart;
}

/** A tetrahedron as the cell of a part. */
function solid(): IAutoMovieCompiledModel.ICell {
  return convexCell([
    { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
  ])!.cell!;
}

function positionsOf({ geometry }: IAutoMovieModelPart): IAutoMovieMesh["positions"] {
  assert.ok(geometry.type === "mesh");
  return geometry.mesh.positions;
}

describe("detachParts", (): void => {
  test("copies no drawing, whatever the number of its uses and readers", (): void => {
    const drawing = draw([...TRIANGLE]);
    const kept = { parts: ["a", "b", "c"].map((id) => part(id, drawing)) };
    for (const read of [detachParts(kept), detachParts(kept)]) {
      assert.deepEqual(read, kept);
      for (const { geometry } of read.parts) assert.equal(geometry, drawing);
    }
  });

  test("copies no mesh of a drawing where something else names it too", (): void => {
    const geometry = draw([...TRIANGLE]);
    assert.ok(geometry.type === "mesh");
    const kept = { parts: [part("a", geometry)], sites: [{ mesh: geometry.mesh, at: [1] }] };
    const read = detachParts(kept);
    assert.deepEqual(read, kept);
    assert.equal(read.sites[0]!.mesh, geometry.mesh);
    assert.notEqual(read.sites[0]!.at, kept.sites[0]!.at);
  });

  test("copies no solid of a cell, wherever it is named, and computes no table of it", (): void => {
    const cell = solid();
    const kept = { parts: [part("a", cell.geometry)], cells: new Map([["a", cell]]), solids: [{ hull: cell.hull, points: cell.points }] };
    const read = detachParts(kept);
    assert.equal(typeof Object.getOwnPropertyDescriptor(cell.hull, "flat")!.get, "function");
    assert.equal(read.cells.get("a"), cell);
    assert.equal(read.solids[0]!.hull, cell.hull);
    assert.equal(read.solids[0]!.points, cell.points);
    assert.notEqual(read.cells, kept.cells);
    assert.throws(() => { read.solids[0]!.hull.vertices[0]!.x = 7; }, TypeError);
    assert.throws(() => { read.solids[0]!.hull.radius = 7; }, TypeError);
  });

  test("lends the hull of a cell whose own drawing cannot be frozen", (): void => {
    const { geometry: _geometry, ...rest } = solid();
    const cell: IAutoMovieCompiledModel.ICell = {
      ...rest, geometry: draw(Float32Array.from(TRIANGLE)) as IAutoMovieCompiledModel.ICell["geometry"],
    };
    const read = detachParts({ parts: [part("a", cell.geometry)], cells: new Map([["a", cell]]) });
    assert.equal(read.cells.get("a")!.hull, cell.hull);
    assert.notEqual(read.cells.get("a")!.geometry.mesh.positions, cell.geometry.mesh.positions);
  });

  test("lets nobody write into a shared drawing", (): void => {
    const { parts } = detachParts({ parts: [part("a", draw([...TRIANGLE]))] });
    assert.throws(() => { positionsOf(parts[0]!)[0] = 7; }, TypeError);
  });

  test("gives each reader its own copy of a drawing that cannot be frozen", (): void => {
    const kept = { parts: [part("a", draw(Float32Array.from(TRIANGLE)))] };
    positionsOf(detachParts(kept).parts[0]!)[0] = 7;
    assert.deepEqual(Array.from(positionsOf(detachParts(kept).parts[0]!)), TRIANGLE);
  });

  test("copies a drawing that is frozen only around its typed array", (): void => {
    const kept = { parts: [part("a", Object.freeze(draw(Float32Array.from(TRIANGLE))))] };
    positionsOf(detachParts(kept).parts[0]!)[0] = 7;
    assert.deepEqual(Array.from(positionsOf(detachParts(kept).parts[0]!)), TRIANGLE);
  });

  test("lets nobody write into the open numbers of a frozen drawing", (): void => {
    const { parts } = detachParts({ parts: [part("a", Object.freeze(draw([...TRIANGLE])))] });
    assert.throws(() => { positionsOf(parts[0]!)[0] = 7; }, TypeError);
  });

  test("gives each reader its own copy of everything else", (): void => {
    const kept = { parts: [part("a", draw([...TRIANGLE]))], sites: [{ id: "grip" }] };
    const read = detachParts(kept);
    read.parts[0]!.transform!.translation.x = 9;
    read.sites[0]!.id = "moved";
    read.parts.splice(0, 1);
    assert.equal(kept.parts[0]!.transform!.translation.x, 1);
    assert.equal(kept.sites[0]!.id, "grip");
    assert.equal(kept.parts.length, 1);
  });
});
