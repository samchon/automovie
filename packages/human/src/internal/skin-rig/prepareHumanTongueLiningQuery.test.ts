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
      }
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
});
