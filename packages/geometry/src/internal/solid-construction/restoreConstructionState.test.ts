import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";

import { solidMeshIncidence } from "../solid-mesh/solidMeshIncidence";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;
const solidMeshWriteVertex = AutoMovieGeometrySolidMeshOperations.solidMeshWriteVertex;
const restoreConstructionState = AutoMovieGeometrySolidConstructionOperations.restoreConstructionState;
const snapConstructionState = AutoMovieGeometrySolidConstructionOperations.snapConstructionState;

describe("restoreConstructionState", () => {
  const surface = (name: string): IAutoMovieSolidSurface => ({
    name,
    orientation: 1,
    jet: (): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: { p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] } }),
  });
  const cycle = (kind: IAutoMovieSolidCycle.ICycle["kind"]): IAutoMovieSolidCycle.ICycle => ({ kind, vertices: [0], chart: [[0, 0]], neighbours: [] });
  // The state after a failed node added face c, its chain, mesh rows and an inversion of face a.
  const grown = (): [IAutoMovieSolidBody.IBody, IAutoMovieConstructionState.IState] => [
    {
      name: "body",
      faces: [
        { surface: surface("a"), stations: [0], phases: [0], cycles: [cycle("hole")], inverted: true },
        { surface: surface("b"), stations: [0], phases: [0], cycles: [] },
        { surface: surface("c"), stations: [0], phases: [0], cycles: [] },
      ],
      mesh: { positions: [0, 0, 0, 1, 1, 1], coordinates: [0, 0, 0, 1, 1, 1], indices: [0, 1, 1], owners: [] },
      blends: [],
    },
    {
      faces: new Map([
        ["a", 0],
        ["b", 1],
        ["c", 2],
      ]),
      chains: new Map([["c", { name: "c", basis: "spline", order: 1, rule: "polar", samples: 4, layers: [] }]]),
      chainList: [],
      chainSurfaces: [surface("a"), surface("c")],
      blendSurfaces: [],
      profiles: [],
      joins: [],
      trims: [],
      diagnostics: [],
      overrides: new Map(),
    },
  ];
  const snapshot: IAutoMovieConstructionState.ISnapshot = {
    faces: 2,
    cycles: [[cycle("end")], []],
    inverted: [undefined, false],
    positions: 3,
    coordinates: 3,
    indices: 0,
    owners: 0,
    blends: 0,
    names: new Set(["a", "b"]),
    chainList: 0,
    chainSurfaces: 1,
    blendSurfaces: 0,
    profiles: 0,
    profileEnds: 0,
    fairs: 0,
    joins: 0,
    trims: 0,
  };

  test("truncates the faces and mesh rows to their recorded lengths", () => {
    const [body, state] = grown();
    restoreConstructionState(body, state, snapshot);
    assert.deepEqual(body.faces.map((face) => face.surface.name), ["a", "b"]);
    assert.deepEqual(body.mesh.positions, [0, 0, 0]);
    assert.deepEqual(body.mesh.coordinates, [0, 0, 0]);
    assert.deepEqual(body.mesh.indices, []);
    assert.equal(state.chainSurfaces.length, 1);
  });

  test("puts back each face's cycles and inversion, dropping an absent one", () => {
    const [body, state] = grown();
    restoreConstructionState(body, state, snapshot);
    assert.deepEqual(body.faces[0]!.cycles, [cycle("end")]);
    assert.equal("inverted" in body.faces[0]!, false);
    assert.equal(body.faces[1]!.inverted, false);
  });

  test("forgets the faces and chains of names the snapshot did not hold", () => {
    const [body, state] = grown();
    restoreConstructionState(body, state, snapshot);
    assert.deepEqual([...state.faces.keys()], ["a", "b"]);
    assert.equal(state.chains.has("c"), false);
  });

  test("truncates present optional lists and leaves absent ones absent", () => {
    const [body, state] = grown();
    restoreConstructionState(body, state, snapshot);
    assert.deepEqual(state.profiles, []);
    assert.equal(state.profileEnds, undefined);
    assert.equal(state.fairs, undefined);
  });

  test("nested retries reuse rows and owner slots without retaining rejected seams", (): void => {
    function finish(retry: boolean) {
      const [body, state] = grown();
      const mesh = solidMeshCreate();
      const evaluators = (): string[] => mesh.owners.map((owner) => owner.surface.name);
      body.mesh = mesh;
      const host: number = solidMeshWriteOwner(mesh, surface("host"));
      solidMeshWriteOwner(mesh, surface("empty"));
      // The clipped row is never indexed. All active host stations coincide.
      solidMeshWriteVertex(mesh, [0, -20, 0], host, -20, 0);
      solidMeshWriteVertex(mesh, [0, 0, 0], host, 2, 0);
      solidMeshWriteVertex(mesh, [1, 0, 0], host, 2, 1);
      solidMeshWriteVertex(mesh, [0, 1, 0], host, 2, 2);
      mesh.indices.push(1, 2, 3);
      if (retry) {
        const outer = snapConstructionState(body, state);
        const discarded = solidMeshWriteOwner(mesh, surface("discarded"));
        solidMeshWriteVertex(mesh, [0, -70, 0], discarded, -70, 0);
        mesh.indices.push(2, 1, 4);
        body.faces[0]!.cycles[0]!.chart[0]![0] = -70;
        const inner = snapConstructionState(body, state);
        const seam = solidMeshWriteOwner(mesh, surface("seam"));
        solidMeshWriteVertex(mesh, [0, 0, 0], seam, -80, 1);
        mesh.indices.push(3, 2, 5);
        body.faces[0]!.cycles[0]!.chart[0]![0] = -80;
        assert.equal(solidMeshIncidence(mesh)[1], 5);
        state.diagnostics.push({ node: "inner", contract: "seam", detail: "duplicate" });
        restoreConstructionState(body, state, inner);
        assert.deepEqual(evaluators(), ["host", "empty", "discarded"]);
        assert.equal(body.faces[0]!.cycles[0]!.chart[0]![0], -70);
        assert.deepEqual(mesh.indices, [1, 2, 3, 2, 1, 4]);
        state.diagnostics.push({ node: "outer", contract: "join", detail: "rejected" });
        restoreConstructionState(body, state, outer);
        assert.deepEqual(evaluators(), ["host", "empty"]);
      }
      const kept = solidMeshWriteOwner(mesh, surface("replacement"));
      assert.deepEqual(evaluators(), ["host", "empty", "replacement"]);
      const far = solidMeshWriteVertex(mesh, [1, 1, 0], kept, 5, 0);
      const copy = solidMeshWriteVertex(mesh, [0, 0, 0], kept, 6, 1);
      // No intermediate read of the ledger after either restore. The final
      // index count and largest row are the same as the abandoned branch.
      mesh.indices.push(3, 2, far, copy, 3, far);
      const active = new Set(mesh.indices);
      const ranges = mesh.owners.map(({ name }, owner) => {
        const stations: number[] = [];
        for (const row of active)
          if (mesh.coordinates[3 * row] === owner)
            stations.push(mesh.coordinates[3 * row + 1]!);
        return [name, stations.length === 0 ? null : [Math.min(...stations), Math.max(...stations)]];
      });
      assert.deepEqual(state.diagnostics.map((d) => d.node), retry ? ["inner", "outer"] : []);
      return {
        positions: mesh.positions,
        coordinates: mesh.coordinates,
        indices: mesh.indices,
        ranges,
        cycles: body.faces[0]!.cycles,
        incidence: solidMeshIncidence(mesh),
      };
    }
    const retried = finish(true);
    assert.deepEqual(retried, finish(false));
    assert.deepEqual(retried.ranges, [["host", [2, 2]], ["empty", null], ["replacement", [5, 6]]]);
    assert.deepEqual(retried.indices, [1, 2, 3, 3, 2, 4, 5, 3, 4]);
  });
});
