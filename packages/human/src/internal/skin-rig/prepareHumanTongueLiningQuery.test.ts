import { AutoMovieCoreGeometry } from "@automovie/core";
import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanTongueLiningQuery } from "./IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "./prepareHumanTongueLiningQuery";

/** Build a curved open sheet with one welded seam column to test refitting. */
function openArchSheet(
  nx: number,
  nz: number,
): { positions: Float64Array; indices: number[] } {
  const cols: number = nz + 1;
  const positions: number[] = [];
  for (let i: number = 0; i <= nx; ++i) {
    const u: number = i / nx;
    for (let j: number = 0; j <= nz; ++j) {
      const v: number = (j / nz) * 2 - 1;
      const x: number = -0.02 + 0.05 * u;
      const z: number = 0.025 * v;
      const y: number = 0.02 - 0.012 * v * v - 0.004 * (u - 0.5) * (u - 0.5);
      positions.push(x, y, z);
    }
  }
  const indices: number[] = [];
  for (let i: number = 0; i < nx; ++i) {
    for (let j: number = 0; j < nz; ++j) {
      const a: number = i * cols + j;
      const b: number = (i + 1) * cols + j;
      const c: number = (i + 1) * cols + j + 1;
      const d: number = i * cols + j + 1;
      indices.push(a, b, c, a, c, d);
    }
  }
  return { positions: Float64Array.from(positions), indices };
}

describe("prepareHumanTongueLiningQuery", (): void => {
  test("matches createSignedMeshQuery open mode across repeated bottom-up refits", (): void => {
    const rest = openArchSheet(6, 6);
    const liningQuery: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
      rest.positions,
      rest.indices,
    );

    const probes: readonly (readonly [number, number, number])[] = [
      [0.005, 0.015, 0],
      [0.005, 0.025, 0],
      [0.012, 0.008, 0.01],
      [-0.025, 0.018, 0.026],
      [0.035, 0.012, -0.02],
      [0.0, 0.019, -0.012],
      [0.02, 0.022, 0.018],
    ];

    const posed: Float64Array = new Float64Array(rest.positions.length);
    for (let poseIndex: number = 0; poseIndex < 4; ++poseIndex) {
      const shiftX: number = 0.002 * poseIndex;
      const liftY: number = -0.0015 * poseIndex;
      const twist: number = 0.08 * poseIndex;
      for (let i: number = 0; i < rest.positions.length; i += 3) {
        const x: number = rest.positions[i]!;
        const y: number = rest.positions[i + 1]!;
        const z: number = rest.positions[i + 2]!;
        posed[i] = x + shiftX + twist * y;
        posed[i + 1] = y + liftY + 0.003 * Math.sin(40 * x + poseIndex);
        posed[i + 2] = z * (1 + 0.04 * poseIndex);
      }

      liningQuery.refit(posed);
      const reference: (
        point: readonly number[],
      ) => IAutoMovieSignedMeshQueryHit =
        AutoMovieCoreGeometry.createSignedMeshQuery(
          {
            positions: Array.from(posed),
            indices: rest.indices,
            normals: null,
            uvs: null,
            skin: null,
          },
          { boundary: "open" },
        );

      for (const p of probes) {
        const actual: IAutoMovieSignedMeshQueryHit = liningQuery.query(p);
        const expected: IAutoMovieSignedMeshQueryHit = reference(p);
        assert.equal(actual.triangle, expected.triangle);
        assert.equal(actual.feature, expected.feature);
        assert.equal(actual.boundary, expected.boundary);
        assert.ok(
          Math.abs(actual.distance - expected.distance) <= 1e-12,
          `pose ${poseIndex} distance mismatch`,
        );
        assert.ok(
          Math.abs(actual.signedDistance - expected.signedDistance) <= 1e-12,
          `pose ${poseIndex} signedDistance mismatch`,
        );
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(
            Math.abs(actual.point[k]! - expected.point[k]!) <= 1e-12,
            `pose ${poseIndex} point[${k}] mismatch`,
          );
          assert.ok(
            Math.abs(actual.normal[k]! - expected.normal[k]!) <= 1e-12,
            `pose ${poseIndex} normal[${k}] mismatch`,
          );
        }
        const hitNormal: Float64Array = new Float64Array(3);
        const withinExact: number = liningQuery.queryWithin(
          p[0]!,
          p[1]!,
          p[2]!,
          expected.distance + 1e-9,
          hitNormal,
        );
        assert.ok(
          Math.abs(withinExact - expected.distance) <= 1e-12,
          `pose ${poseIndex} queryWithin accepted distance mismatch`,
        );
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(
            Math.abs(hitNormal[k]! - expected.normal[k]!) <= 1e-12,
            `pose ${poseIndex} queryWithin normal[${k}] mismatch`,
          );
        }
        if (expected.distance > 1e-6) {
          assert.equal(
            liningQuery.queryWithin(
              p[0]!,
              p[1]!,
              p[2]!,
              expected.distance - 1e-9,
            ),
            Infinity,
            `pose ${poseIndex} queryWithin must prune beyond maxDistance`,
          );
        }
        assert.equal(
          liningQuery.queryWithin(p[0]!, p[1]!, p[2]!, -1e-6),
          Infinity,
        );
        for (const clearance of [0, 0.0005, 0.002]) {
          assert.equal(
            liningQuery.isAdmissible(p[0]!, p[1]!, p[2]!, clearance),
            expected.boundary || expected.signedDistance >= clearance,
            `pose ${poseIndex} isAdmissible mismatch at clearance ${clearance}`,
          );
        }
      }
    }
  });

  test("cached topology key produces exact parity across independently warped realizations", (): void => {
    const rest: { positions: Float64Array; indices: number[] } = openArchSheet(
      5,
      5,
    );
    const cacheKey: object = {};
    const warpedA: Float64Array = Float64Array.from(rest.positions);
    const warpedB: Float64Array = Float64Array.from(rest.positions);
    for (let i: number = 0; i < warpedA.length; i += 3) {
      warpedA[i] = warpedA[i]! * 1.05 + 0.003;
      warpedA[i + 1] = warpedA[i + 1]! * 0.96 - 0.002;
      warpedB[i] = warpedB[i]! * 0.93 - 0.004;
      warpedB[i + 2] = warpedB[i + 2]! * 1.08;
    }
    const queryA: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
      warpedA,
      rest.indices,
      { key: cacheKey, restPositions: rest.positions },
    );
    const queryB: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
      warpedB,
      rest.indices,
      { key: cacheKey, restPositions: rest.positions },
    );
    const refA: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      AutoMovieCoreGeometry.createSignedMeshQuery(
        {
          positions: Array.from(warpedA),
          indices: rest.indices,
          normals: null,
          uvs: null,
          skin: null,
        },
        { boundary: "open" },
      );
    const refB: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
      AutoMovieCoreGeometry.createSignedMeshQuery(
        {
          positions: Array.from(warpedB),
          indices: rest.indices,
          normals: null,
          uvs: null,
          skin: null,
        },
        { boundary: "open" },
      );
    for (const p of [
      [0.005, 0.015, 0],
      [0.012, 0.008, 0.01],
      [-0.02, 0.018, -0.012],
    ] as const) {
      const hitA: IAutoMovieSignedMeshQueryHit = queryA.query(p);
      const expA: IAutoMovieSignedMeshQueryHit = refA(p);
      assert.equal(hitA.triangle, expA.triangle);
      assert.ok(Math.abs(hitA.signedDistance - expA.signedDistance) <= 1e-12);
      const hitB: IAutoMovieSignedMeshQueryHit = queryB.query(p);
      const expB: IAutoMovieSignedMeshQueryHit = refB(p);
      assert.equal(hitB.triangle, expB.triangle);
      assert.ok(Math.abs(hitB.signedDistance - expB.signedDistance) <= 1e-12);
    }
  });

  test("rejects disconnected vertex fans and non-manifold shared edges", (): void => {
    // Two disjoint triangles meeting only at welded vertex 0 (bowtie pinch).
    const bowtiePositions: Float64Array = Float64Array.from([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      0, 0, 0,
      -1, 0, 0,
      0, -1, 0,
    ]);
    assert.throws(
      (): void => {
        prepareHumanTongueLiningQuery(bowtiePositions, [0, 1, 2, 3, 4, 5]);
      },
      /disconnected surface fans/,
    );

    // Three triangles sharing directed/undirected edge (0, 1).
    const threeFanPositions: Float64Array = Float64Array.from([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      0, -1, 0,
      0, 0, 1,
    ]);
    assert.throws(
      (): void => {
        prepareHumanTongueLiningQuery(
          threeFanPositions,
          [0, 1, 2, 1, 0, 3, 0, 1, 4],
        );
      },
      /singly or oppositely paired edges/,
    );
  });

  test("work-count guard: topologyCache builds open-sheet topology once and refits changed coordinates without re-reading indices", (): void => {
    const basePositions: Float64Array = Float64Array.from([
      0, 0, 0,
      1, 0, 0,
      1, 1, 0,
      0, 1, 0,
    ]);
    const shiftedPositions: Float64Array = Float64Array.from([
      0, 0, 0.25,
      1, 0, 0.25,
      1, 1, 0.25,
      0, 1, 0.25,
    ]);
    const rawIndices: readonly number[] = [0, 1, 2, 0, 2, 3];
    let indexReads: number = 0;
    const trackedIndices: ArrayLike<number> = new Proxy(rawIndices, {
      get(target: readonly number[], prop: string | symbol): unknown {
        if (prop === "0") ++indexReads;
        return Reflect.get(target, prop);
      },
    });
    const keyA: object = {};
    const q1: ReturnType<typeof prepareHumanTongueLiningQuery> =
      prepareHumanTongueLiningQuery(basePositions, trackedIndices, {
        key: keyA,
        restPositions: basePositions,
      });
    const readsAfterCold: number = indexReads;
    assert.ok(readsAfterCold > 0);
    assert.ok(Math.abs(q1.query([0.5, 0.5, 0.5]).signedDistance - 0.5) <= 1e-12);

    // Same topology key with changed realization positions must refit in O(F)
    // without re-reading triangle indices for weld/manifold/BVH construction.
    const q2: ReturnType<typeof prepareHumanTongueLiningQuery> =
      prepareHumanTongueLiningQuery(shiftedPositions, trackedIndices, {
        key: keyA,
        restPositions: basePositions,
      });
    assert.equal(indexReads, readsAfterCold);
    const hit2a: ReturnType<typeof q2.query> = q2.query([0.5, 0.5, 0.5]);
    assert.ok(Math.abs(hit2a.signedDistance - 0.25) <= 1e-12);

    // Result ownership & snapshot isolation: mutating caller positions or running
    // another query must not mutate previously returned hits or q2's refitted surface.
    shiftedPositions.fill(99);
    const hit2b: ReturnType<typeof q2.query> = q2.query([0.5, 0.5, 0.75]);
    assert.ok(Math.abs(hit2a.signedDistance - 0.25) <= 1e-12);
    assert.ok(Math.abs(hit2a.point[2]! - 0.25) <= 1e-12);
    assert.ok(Math.abs(hit2b.signedDistance - 0.5) <= 1e-12);
    assert.notEqual(hit2a.point, hit2b.point);
    assert.notEqual(hit2a.normal, hit2b.normal);

    // Stale-input invalidation: reusing keyA with a different indices array
    // (reversed winding flips normal sign) must rebuild topology instead of serving stale cache.
    const reversedIndices: readonly number[] = [0, 2, 1, 0, 3, 2];
    let reversedReads: number = 0;
    const trackedReversed: ArrayLike<number> = new Proxy(reversedIndices, {
      get(target: readonly number[], prop: string | symbol): unknown {
        if (prop === "0") ++reversedReads;
        return Reflect.get(target, prop);
      },
    });
    const qReversed: ReturnType<typeof prepareHumanTongueLiningQuery> =
      prepareHumanTongueLiningQuery(basePositions, trackedReversed, {
        key: keyA,
        restPositions: basePositions,
      });
    assert.ok(reversedReads > 0);
    assert.ok(Math.abs(qReversed.query([0.5, 0.5, 0.5]).signedDistance + 0.5) <= 1e-12);

    // Stale-input invalidation: reusing keyA with a different restPositions buffer
    // must also invalidate and rebuild cleanly.
    const altRest: Float64Array = Float64Array.from(basePositions);
    const readsBeforeAlt: number = reversedReads;
    prepareHumanTongueLiningQuery(altRest, trackedReversed, {
      key: keyA,
      restPositions: altRest,
    });
    assert.ok(reversedReads > readsBeforeAlt);

    // Distinct key must build its own topology cleanly.
    const keyB: object = {};
    prepareHumanTongueLiningQuery(basePositions, trackedIndices, {
      key: keyB,
      restPositions: basePositions,
    });
    assert.ok(indexReads > readsAfterCold);

    // Signed-zero weld parity: vertex 0 (-0,-0,-0) and vertex 4 (+0,+0,+0) must
    // weld into one interior diagonal edge (boundary === false) and match
    // createSignedMeshQuery bit-for-bit on signed-zero probes.
    const signedZeroRest: Float64Array = Float64Array.of(
      -0, -0, -0,
      1, -0, -0,
      1, 1, -0,
      -0, 1, -0,
      0, 0, 0,
    );
    const signedZeroIndices: readonly number[] = [0, 1, 2, 4, 2, 3];
    const qSignedZero: ReturnType<typeof prepareHumanTongueLiningQuery> =
      prepareHumanTongueLiningQuery(signedZeroRest, signedZeroIndices);
    const refSignedZero: ReturnType<
      typeof AutoMovieCoreGeometry.createSignedMeshQuery
    > = AutoMovieCoreGeometry.createSignedMeshQuery(
      {
        positions: Array.from(signedZeroRest),
        normals: null,
        uvs: null,
        indices: [...signedZeroIndices],
        skin: null,
      },
      { boundary: "open" },
    );
    const diagHit: ReturnType<typeof qSignedZero.query> = qSignedZero.query([
      0.5, 0.5, 0.25,
    ]);
    assert.equal(diagHit.boundary, false);
    assert.ok(Math.abs(diagHit.signedDistance - 0.25) <= 1e-12);
    for (const probe of [
      [0.5, 0.5, -0],
      [0.5, 0.5, 0],
    ] as const) {
      const actualHit: ReturnType<typeof qSignedZero.query> =
        qSignedZero.query(probe);
      const expectedHit: ReturnType<typeof refSignedZero> = refSignedZero(probe);
      assert.equal(actualHit.distance, 0);
      assert.equal(
        Object.is(actualHit.signedDistance, expectedHit.signedDistance),
        true,
      );
      assert.equal(Object.is(actualHit.normal[0], expectedHit.normal[0]), true);
      assert.equal(Object.is(actualHit.normal[1], expectedHit.normal[1]), true);
      assert.equal(Object.is(actualHit.normal[2], expectedHit.normal[2]), true);
    }

    // Out-of-range vertex index must throw instead of silently aliasing vertex 0.
    assert.throws((): void => {
      prepareHumanTongueLiningQuery(basePositions, [0, 1, 99]);
    });

    // `deferRefit = true` skips the initial rest refit and matches eager refit after `refit(posed)`.
    const deferredPosed: Float64Array = Float64Array.from([
      0, 0, 0.25,
      1, 0, 0.25,
      1, 1, 0.25,
      0, 1, 0.25,
    ]);
    const deferred: ReturnType<typeof prepareHumanTongueLiningQuery> =
      prepareHumanTongueLiningQuery(basePositions, rawIndices, undefined, true);
    deferred.refit(deferredPosed);
    const hitDeferred: ReturnType<typeof deferred.query> = deferred.query([
      0.5, 0.5, 0.75,
    ]);
    assert.deepEqual(hitDeferred, hit2b);
  });
});
