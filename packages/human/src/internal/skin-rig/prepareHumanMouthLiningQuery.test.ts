import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanMouthLining } from "./IHumanMouthLining";
import { prepareHumanMouthLiningQuery } from "./prepareHumanMouthLiningQuery";

describe("prepareHumanMouthLiningQuery", (): void => {
  test("closure-prepare guard: posed calls refit in O(F) without re-reading indices or aliasing prior pose queries", (): void => {
    const restBody: number[] = [
      // Vertex 0 is an unrelated non-lining body vertex; vertices 1..4 form a 2-triangle lining quad.
      10, 10, 10,
      0, 0, 0,
      1, 0, 0,
      1, 1, 0,
      0, 1, 0,
    ];
    const rawIndices: number[] = [0, 1, 2, 0, 2, 3];
    let indexReads: number = 0;
    const trackedIndices: number[] = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (prop === "0") ++indexReads;
        return Reflect.get(target, prop);
      },
    });
    const lining: IHumanMouthLining = {
      vertices: [1, 2, 3, 4],
      indices: trackedIndices,
    };
    const fakePrepared: IAutoMovieHumanPreparedSkin = {
      bodyMesh: {
        positions: restBody,
        normals: null,
        uvs: null,
        indices: [1, 2, 3, 1, 3, 4],
        skin: null,
      },
    } as unknown as IAutoMovieHumanPreparedSkin;

    const queryAtPose: ReturnType<typeof prepareHumanMouthLiningQuery> =
      prepareHumanMouthLiningQuery(fakePrepared, lining);
    const readsAfterPrepare: number = indexReads;
    assert.ok(readsAfterPrepare > 0);

    const makePosed: (zShift: number) => Float64Array = (
      zShift: number,
    ): Float64Array =>
      Float64Array.from([
        10, 10, 10,
        0, 0, zShift,
        1, 0, zShift,
        1, 1, zShift,
        0, 1, zShift,
      ]);

    const posedA: Float64Array = makePosed(0.2);
    const posedB: Float64Array = makePosed(0.5);
    const posedC: Float64Array = makePosed(-0.1);

    const qA: (point: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      queryAtPose(posedA);
    const qB: (point: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      queryAtPose(posedB);
    const qC: (point: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      queryAtPose(posedC);

    // Returned closure must never re-read triangle indices or rebuild topology per pose.
    assert.equal(indexReads, readsAfterPrepare);

    // Simultaneously held pose closures must stay independent and match exact signed queries.
    const probe: readonly [number, number, number] = [0.5, 0.5, 0.8];
    const refA: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      AutoMovieCoreGeometry.createSignedMeshQuery(
        {
          positions: Array.from(posedA.subarray(3)),
          indices: rawIndices,
          normals: null,
          uvs: null,
          skin: null,
        },
        { boundary: "open" },
      );
    const refB: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      AutoMovieCoreGeometry.createSignedMeshQuery(
        {
          positions: Array.from(posedB.subarray(3)),
          indices: rawIndices,
          normals: null,
          uvs: null,
          skin: null,
        },
        { boundary: "open" },
      );
    const refC: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      AutoMovieCoreGeometry.createSignedMeshQuery(
        {
          positions: Array.from(posedC.subarray(3)),
          indices: rawIndices,
          normals: null,
          uvs: null,
          skin: null,
        },
        { boundary: "open" },
      );

    assert.ok(Math.abs(qA(probe).signedDistance - refA(probe).signedDistance) <= 1e-12);
    assert.ok(Math.abs(qB(probe).signedDistance - refB(probe).signedDistance) <= 1e-12);
    assert.ok(Math.abs(qC(probe).signedDistance - refC(probe).signedDistance) <= 1e-12);
    assert.equal(indexReads, readsAfterPrepare);
  });
});
