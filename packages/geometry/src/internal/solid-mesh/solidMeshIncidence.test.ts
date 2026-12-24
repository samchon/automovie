import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshCreate } from "./solidMeshCreate";
import { solidMeshIncidence } from "./solidMeshIncidence";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

function entries(map: Map<string, number>): [string, number][] {
  return [...map.entries()].sort(([a]: [string, number], [b]: [string, number]): number => (a < b ? -1 : a > b ? 1 : 0));
}

describe("solidMeshIncidence", (): void => {
  test("counts undirected and directed edges of every triangle", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    mesh.indices.push(0, 1, 2, 0, 2, 3);
    const [ledger, largest]: ReturnType<typeof solidMeshIncidence> = solidMeshIncidence(mesh);
    assert.equal(largest, 3);
    assert.equal(ledger, mesh.ledger);
    assert.deepEqual(entries(ledger.pairs), [["0/1", 1], ["0/2", 2], ["0/3", 1], ["1/2", 1], ["2/3", 1]]);
    assert.deepEqual([...ledger.occupied].sort(), ["0/1", "0/2", "0/3", "1/2", "2/3"]);
    assert.deepEqual(entries(ledger.directed), [["0/1", 1], ["0/2", 1], ["1/2", 1], ["2/0", 1], ["2/3", 1], ["3/0", 1]]);
    assert.deepEqual(ledger.seen, [0, 1, 2, 0, 2, 3]);
  });

  test("takes back truncated triangles and reads replacements from the first change", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    mesh.indices.push(0, 1, 2, 0, 2, 3);
    solidMeshIncidence(mesh);
    // Restore to one triangle, then add a different second one.
    mesh.indices.length = 3;
    mesh.indices.push(2, 1, 4);
    const [ledger, largest]: ReturnType<typeof solidMeshIncidence> = solidMeshIncidence(mesh);
    assert.equal(largest, 4);
    assert.deepEqual(entries(ledger.pairs), [["0/1", 1], ["0/2", 1], ["1/2", 2], ["1/4", 1], ["2/4", 1]]);
    assert.deepEqual([...ledger.occupied].sort(), ["0/1", "0/2", "1/2", "1/4", "2/4"]);
    assert.equal(ledger.directed.has("2/3"), false);
    assert.equal(ledger.directed.get("2/1"), 1);
    assert.equal(ledger.directed.get("1/2"), 1);
    assert.deepEqual(ledger.seen, [0, 1, 2, 2, 1, 4]);
    assert.equal(solidMeshIncidence(mesh)[1], 4);
    mesh.indices.length = 3;
    assert.equal(solidMeshIncidence(mesh)[1], 2);
    mesh.indices.length = 0;
    assert.equal(solidMeshIncidence(mesh)[1], -1);
  });

  test("a change inside a triangle rereads that whole triangle", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    mesh.indices.push(0, 1, 2);
    solidMeshIncidence(mesh);
    mesh.indices[2] = 5;
    const [ledger, largest]: ReturnType<typeof solidMeshIncidence> = solidMeshIncidence(mesh);
    assert.equal(largest, 5);
    assert.deepEqual(entries(ledger.pairs), [["0/1", 1], ["0/5", 1], ["1/5", 1]]);
    assert.deepEqual(ledger.seen, [0, 1, 5]);
  });

  test("creates a ledger for a mesh without one", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = { positions: [], indices: [3, 4, 5], coordinates: [], owners: [] };
    const [ledger, largest]: ReturnType<typeof solidMeshIncidence> = solidMeshIncidence(mesh);
    assert.equal(largest, 5);
    assert.equal(ledger.pairs.size, 3);
    assert.equal(mesh.ledger, undefined);
  });
});
