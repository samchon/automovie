import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshIncidence } from "../solid-mesh/solidMeshIncidence";

import { solidBodyCreate } from "./solidBodyCreate";
import { solidBodyDraw } from "./solidBodyDraw";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;

function plane(name: string, z: number): IAutoMovieSolidSurface {
  return {
    name,
    orientation: 1,
    jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: {
      p: [u, v, z], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
    } }),
  };
}

describe("solidBodyDraw", (): void => {
  test("preserves directed domain edges across private faces and public reads", (): void => {
    for (const inverted of [false, true]) {
      const body: IAutoMovieSolidBody.IBody = solidBodyCreate("pair", [
        { surface: plane("a", 0), stations: [0, 0.5, 1], phases: [0, 0.5, 1] },
        { surface: plane("b", 0), stations: [0, 0.5, 1], phases: [0, 0.5, 1] },
      ]);
      body.faces[1]!.inverted = inverted;
      const chart: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const owner: number = solidMeshWriteOwner(body.mesh, body.faces[0]!.surface);
      for (const [u, v] of chart) {
        body.mesh.positions.push(u, v, 0);
        body.mesh.coordinates.push(owner, u, v);
      }
      for (const face of body.faces)
        face.meshLoops = [{ kind: "island", vertices: [0, 1, 2, 3], chart }];
      const result: ReturnType<typeof solidBodyDraw> = solidBodyDraw(
        body, undefined, undefined, true,
      );
      assert.equal(result.success, inverted);
      if (!result.success) {
        assert.equal(result.errors[0]!.face, "b");
        assert.match(result.errors[0]!.reason, /directed incidence/);
      }
      const [ledger] = solidMeshIncidence(body.mesh);
      assert.equal(ledger.pairs.get("0/1"), inverted ? 2 : 1);
      assert.equal(ledger.pairs.get("0/4"), 2);
      assert.equal(ledger.pairs.get("0/5"), inverted ? 2 : undefined);
    }
  });

  test("an append-only draw consumes the initial triangle prefix once", (): void => {
    const body: IAutoMovieSolidBody.IBody = solidBodyCreate("stack", [
      { surface: plane("low", 0), stations: [0, 1], phases: [0, 1] },
    ]);
    assert.ok(solidBodyDraw(body).success);
    const first: number = body.mesh.indices[0]!;
    let reads: number = 0;
    Object.defineProperty(body.mesh.indices, 0, {
      get(): number { ++reads; return first; },
    });
    const upper: IAutoMovieSolidBody.IBody = solidBodyCreate("upper", [
      { surface: plane("middle", 1), stations: [0, 1], phases: [0, 1] },
      { surface: plane("high", 2), stations: [0, 1], phases: [0, 1] },
    ]);
    const draw: ReturnType<typeof solidBodyDraw> = solidBodyDraw(
      { ...upper, mesh: body.mesh }, undefined, undefined, true,
    );
    assert.ok(draw.success);
    assert.equal(reads, 1);
    assert.equal(body.mesh.indices.length, 18);
  });

  test("meshes every face of the body into its one mesh", (): void => {
    const body: IAutoMovieSolidBody.IBody = solidBodyCreate("pair", [
      { surface: plane("low", 0), stations: [0, 1], phases: [0, 1] },
      { surface: plane("high", 1), stations: [0, 1], phases: [0, 1] },
    ]);
    const draw = solidBodyDraw(body);
    assert.ok(draw.success);
    assert.equal(draw.value.length, 2);
    assert.deepEqual(body.mesh.owners.map((owner): string => owner.name), ["low", "high"]);
    const heights: Set<number> = new Set();
    for (let k: number = 2; k < body.mesh.positions.length; k += 3) heights.add(body.mesh.positions[k]!);
    assert.deepEqual([...heights].sort(), [0, 1]);
    assert.ok(body.mesh.indices.length >= 12);
  });

  test("an empty body draws nothing", (): void => {
    const body: IAutoMovieSolidBody.IBody = solidBodyCreate("empty", []);
    assert.deepEqual(solidBodyDraw(body), { success: true, value: [] });
    assert.deepEqual(body.mesh.indices, []);
  });

  test("retains the admitted face and original finding when another face is refused", (): void => {
    const refused = refuseGeometry("surface", "The declared chart has a collapsed derivative.", {
      path: "chart.jet", value: { u: 0, v: 0 },
    });
    const body: IAutoMovieSolidBody.IBody = solidBodyCreate("pair", [
      { surface: { ...plane("bad", 0), jet: () => refused }, stations: [0, 1], phases: [0, 1] },
      { surface: plane("good", 1), stations: [0, 1], phases: [0, 1] },
    ]);
    const draw = solidBodyDraw(body);
    assert.ok(!draw.success);
    assert.deepEqual(draw.errors, [{ ...refused.errors[0]!, face: "bad" }]);
    assert.deepEqual(draw.value[0], []);
    assert.equal(draw.value.length, 2);
    assert.deepEqual(body.mesh.owners.map((owner): string => owner.name), ["good"]);
    assert.ok(body.mesh.indices.length > 0);
  });
});
