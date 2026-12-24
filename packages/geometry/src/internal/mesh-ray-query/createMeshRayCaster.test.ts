import { nclose, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieMeshRayCaster, IAutoMovieMeshRayHit } from "@automovie/interface";

import { createMeshRayCaster } from "./createMeshRayCaster";

function throwsError(task: () => unknown, messageIncludes: string): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return error instanceof Error && error.message.includes(messageIncludes);
  }
}

describe("createMeshRayCaster", (): void => {
  test("compiled rays preserve admission and hit order across SAH splits", (): void => {
    const create = createMeshRayCaster;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const ray: IAutoMovieMeshRayCaster = create(mesh);
    const origin = [0.2, 0.2, 1] as const;
    const down = [0, 0, -1] as const;
    const travel: number | null = ray.nearest(origin, down, 1, 1);
    const open: IAutoMovieMeshRayHit | null = ray.nearestHit(
      origin,
      down,
      Infinity,
    );
    assert.equal(
      travel !== null &&
        nclose(travel, 1, ulps(1, 4)) &&
        open?.triangle === 0 &&
        nclose(open.distance, 1, ulps(1, 4)) &&
        ray.blocked(origin, down, 1),
      true,
      "admitted finite and open travel bounds",
    );
    assert.deepEqual(
      ray.nearestHit(origin, down, 2, 0, { excludedTriangles: new Set([0]) }),
      null,
      "origin-face exclusion",
    );
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const hit: IAutoMovieMeshRayHit | null = ray.nearestHit(
        [0, 0.25, 0.25],
        [scale, 0, -scale],
        Infinity,
      );
      assert.equal(
        hit?.triangle === 0 && nclose(hit.distance, Math.SQRT2 / 4, ulps(1, 4)),
        true,
        "unit travel under extreme finite direction scales",
      );
    }
    mesh.positions.fill(45);
    const copied: number | null = ray.nearest(origin, down, 2);
    assert.equal(
      copied !== null && nclose(copied, 1, ulps(1, 4)),
      true,
      "copied geometry",
    );
    const far: number = 1.2e308;
    const invalid: [string, () => unknown, string][] = [
      [
        "zero direction",
        () => ray.nearest(origin, [0, 0, 0], 2),
        "nonzero direction",
      ],
      [
        "out-of-range exclusion",
        () =>
          ray.nearestHit(origin, down, 2, 0, {
            excludedTriangles: new Set([1]),
          }),
        "original triangles",
      ],
      [
        "unrepresentable travel",
        () =>
          create({
            ...mesh,
            positions: [0, 0, far, 1, 0, far, 0, 1, far],
          }).nearestHit([0.2, 0.2, -far], [0, 0, 1], Infinity),
        "overflows for triangle 0",
      ],
    ];
    assert.deepEqual(
      invalid
        .filter(([, attempt, message]) => !throwsError(attempt, message))
        .map(([name]) => name),
      [],
      "invalid ray, mesh and arithmetic cases",
    );

    // The root splits on X. Its right child splits on Y between the two faces
    // spanning the ray origin. Their equal Y centroids retain X order, so the
    // right-first walk tests reverse winding first and forward winding last.
    const positions: number[] = [];
    const placements: readonly (readonly [number, number])[] = [
      [2, 0],
      [1, 0],
      [0, -20],
      [0, -10],
      [3, 10],
      [3, 20],
      [-60, 0],
      [-70, 0],
      [-80, 0],
      [-90, 0],
      [-100, 0],
      [-110, 0],
    ];
    for (const [i, [x, y]] of placements.entries()) {
      const a: readonly number[] = [x - 5, y, 0];
      const b: readonly number[] = [x + 5, y, 0];
      const c: readonly number[] = [x - 5, y + 2, 0];
      positions.push(...a, ...(i === 0 ? c : b), ...(i === 0 ? b : c));
    }
    const stacked: IAutoMovieMesh = { ...mesh, indices: null, positions };
    const split: IAutoMovieMeshRayCaster = create(stacked);
    const peer: IAutoMovieMeshRayCaster = create(stacked);
    const edge = [0, 0, 0] as const;
    const above = [0, 0, 1] as const;
    const excludeForward = { excludedTriangles: new Set([1]) };
    for (let repeat: number = 0; repeat < 2; ++repeat) {
      const hit: IAutoMovieMeshRayHit | null = split.nearestHit(edge, down, 0);
      assert.equal(
        hit?.triangle === 0 && Object.is(hit.distance, 0),
        true,
        "lowest original ordinal wins and last visit supplies the raw zero",
      );
      assert.equal(
        Object.is(peer.nearest(edge, down, 0, 0, excludeForward), -0),
        true,
        "peer retains the reverse-winding zero after exclusion",
      );
      assert.equal(
        !split.blocked(above, down, 0),
        true,
        "a shorter upper bound misses",
      );
      const inclusive: IAutoMovieMeshRayHit | null = split.nearestHit(
        above,
        down,
        1,
        1,
      );
      assert.equal(
        inclusive?.triangle === 0 && nclose(inclusive.distance, 1, ulps(1, 4)),
        true,
        "the tied edge is one metre down at both travel endpoints",
      );
      assert.equal(
        Object.is(split.nearest(edge, down, 0, 0, excludeForward), -0),
        true,
        "the prepared caster also preserves the excluded zero",
      );
    }

    // Looking up an exclusion is a live input. The nested left-branch read must
    // leave the outer read's pending right-subtree visit intact.
    class NestedReadExclusions extends Set<number> {
      override has(ordinal: number): boolean {
        const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
          [-90, 0, 1],
          down,
          1,
          1,
        );
        assert.equal(
          nested?.triangle === 9 && nclose(nested.distance, 1, ulps(1, 4)),
          true,
          "nested read reaches the left subtree",
        );
        return super.has(ordinal);
      }
    }
    const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
      edge,
      down,
      0,
      0,
      {
        excludedTriangles: new NestedReadExclusions(),
      },
    );
    assert.equal(
      nested?.triangle === 0 && Object.is(nested.distance, 0),
      true,
      "nested traversal leaves the outer triangle order intact",
    );

    // The SAH X split isolates the negative-X point triangles in the left leaf
    // and places the unit face before the huge face in the right leaf.
    const huge: number = 1e155;
    const overflow: IAutoMovieMeshRayCaster = create({
      ...stacked,
      positions: [
        ...[0, 0, 0, huge, 0, 0, 0, huge, 0],
        ...[0, 0, 0, 1, 0, 0, 0, 1, 0],
        ...[-1e156, -1e156, -1e156, 1e156].flatMap((x: number): number[] => [
          x, 0, 0, x, 0, 0, x, 0, 0,
        ]),
      ],
    });
    assert.equal(
      overflow.blocked(origin, down, 1),
      true,
      "blocked exits at the unit face",
    );
    assert.equal(
      throwsError(
        (): boolean =>
          overflow.blocked(origin, down, 1, 0, {
            excludedTriangles: new Set([1]),
          }),
        "overflows for triangle 0",
      ),
      true,
      "excluding the unit face exposes the determinant overflow",
    );
    assert.equal(
      overflow.blocked(origin, down, 1),
      true,
      "blocked repeats after refusal",
    );
  });
});
