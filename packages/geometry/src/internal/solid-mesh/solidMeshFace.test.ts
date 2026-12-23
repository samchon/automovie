import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { solidMeshCreate } from "./solidMeshCreate";
import { solidMeshFace } from "./solidMeshFace";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

function plane(orientation: 1 | -1): IAutoMovieSolidSurface {
  return {
    name: "plane",
    orientation,
    jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: {
      p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
    } }),
  };
}

// Signed z areas of the emitted triangles.
function areas(mesh: IAutoMovieSolidMesh.IMesh): number[] {
  const p: number[] = mesh.positions;
  const out: number[] = [];
  for (let k: number = 0; k < mesh.indices.length; k += 3) {
    const a: number = 3 * mesh.indices[k]!;
    const b: number = 3 * mesh.indices[k + 1]!;
    const c: number = 3 * mesh.indices[k + 2]!;
    out.push(((p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!) - (p[b + 1]! - p[a + 1]!) * (p[c]! - p[a]!)) / 2);
  }
  return out;
}

function face(orientation: 1 | -1, inverted?: boolean): IAutoMovieSolidMesh.IFace {
  return { surface: plane(orientation), stations: [0, 0.5, 1], phases: [0, 0.5, 1], loops: [], inverted };
}

describe("solidMeshFace", (): void => {
  test("reads a reusable jet once per untrimmed sample without retaining derivatives", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    const input: IAutoMovieSolidMesh.IFace = face(1);
    let calls: number = 0;
    let secondOrder: number = 0;
    const jet: IAutoMovieSolidSurface.IJet = {
      p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0],
      get uu(): AutoMovieVector3Tuple {
        ++secondOrder;
        return [0, 0, 0];
      },
      uv: [0, 0, 0], vv: [0, 0, 0],
    };
    input.surface.jet = (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
      ++calls;
      jet.p[0] = u;
      jet.p[1] = v;
      return { success: true, value: jet };
    };
    assert.ok(solidMeshFace(mesh, input).success);
    assert.equal(calls, 9);
    assert.equal(secondOrder, 0);
    jet.p[0] = 100;
    assert.ok(Math.abs(areas(mesh).reduce((a: number, b: number): number => a + b, 0) - 1) <= 1e-12);
  });

  test("rejects a singular untrimmed chart even with a point reader", (): void => {
    const input: IAutoMovieSolidMesh.IFace = face(1);
    input.surface.point = (u: number, v: number): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =>
      ({ success: true, value: [u, v, 0] });
    const read: IAutoMovieSolidSurface["jet"] = input.surface.jet;
    input.surface.jet = (u: number, v: number): ReturnType<typeof read> => {
      const sample: ReturnType<typeof read> = read(u, v);
      if (sample.success && u === 0.5 && v === 0.5) sample.value.v = sample.value.u;
      return sample;
    };
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    const result: ReturnType<typeof solidMeshFace> = solidMeshFace(mesh, input);
    assert.ok(!result.success);
    assert.match(result.errors[0]!.reason, /regular representable chart jets/);
    assert.equal(mesh.positions.length, 0);
  });

  test("skips directed lookups for fresh vertices after synchronizing the ledger", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    let reads: number = 0;
    mesh.ledger!.directed = new class extends Map<string, number> {
      public override get(key: string): number | undefined {
        ++reads;
        return super.get(key);
      }
    }();
    assert.ok(solidMeshFace(mesh, face(1)).success);
    assert.equal(reads, 0);
    const corners: number = mesh.indices.length;
    assert.ok(solidMeshFace(mesh, face(-1)).success);
    assert.equal(reads, corners);
  });

  test("tiles an untrimmed plane face with triangles wound by its orientation", (): void => {
    for (const { input, sign } of [
      { input: face(1), sign: 1 },
      { input: face(-1), sign: -1 },
      { input: face(1, true), sign: -1 },
    ]) {
      const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
      assert.ok(solidMeshFace(mesh, input).success);
      const signed: number[] = areas(mesh);
      assert.ok(signed.length > 0);
      assert.ok(signed.every((area: number): boolean => area * sign > 0), JSON.stringify(signed));
      assert.ok(Math.abs(signed.reduce((sum: number, area: number): number => sum + area, 0) - sign) <= 1e-12);
    }
  });

  test("registers the surface owner and each vertex's chart", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    assert.ok(solidMeshFace(mesh, face(1)).success);
    assert.deepEqual(mesh.owners.map((owner: IAutoMovieSolidMesh.IOwner): string => owner.name), ["plane"]);
    assert.equal(mesh.coordinates.length, mesh.positions.length);
    for (let k: number = 0; k < mesh.positions.length; k += 3) {
      assert.equal(mesh.coordinates[k], 0);
      assert.equal(mesh.positions[k], mesh.coordinates[k + 1]);
      assert.equal(mesh.positions[k + 1], mesh.coordinates[k + 2]);
    }
  });
});
