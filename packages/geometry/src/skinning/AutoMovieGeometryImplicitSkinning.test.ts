import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryImplicitSkinning } from "./AutoMovieGeometryImplicitSkinning";

describe("AutoMovieGeometryImplicitSkinning", (): void => {
  test("partitions ranges and bakes adaptive in-betweens individually and in lockstep batches", (): void => {
    // partitionRange: empty count -> [], positive counts -> contiguous covering [0, count).
    assert.deepEqual(AutoMovieGeometryImplicitSkinning.partitionRange(0, 4, 2), []);
    for (const [count, maxRanges, minGrain] of [
      [3, 4, 5],
      [10, 3, 2],
      [17, 5, 1],
    ] as const) {
      const ranges = AutoMovieGeometryImplicitSkinning.partitionRange(
        count,
        maxRanges,
        minGrain,
      );
      assert.ok(ranges.length >= 1 && ranges.length <= maxRanges);
      assert.equal(ranges[0]!.start, 0);
      assert.equal(ranges.at(-1)!.end, count);
      for (let i: number = 1; i < ranges.length; ++i)
        assert.equal(ranges[i]!.start, ranges[i - 1]!.end);
    }

    // bakeInBetweens: linear displacement keeps only endpoints; nonlinear/kinked refines and respects limit.
    for (const scale of [1e-2, 1, 1e2]) {
      const linear = AutoMovieGeometryImplicitSkinning.bakeInBetweens({
        from: 0,
        to: scale,
        tolerance: 1e-6 * scale,
        limit: 16,
        sample: (angle: number) => ({
          vertices: new Int32Array([0]),
          shifts: new Float64Array([angle, -0.5 * angle, 0.25 * angle]),
        }),
      });
      assert.equal(linear.length, 2);
      assert.equal(linear[0]!.angle, 0);
      assert.equal(linear[1]!.angle, scale);

      const kink = (angle: number) => {
        const u: number = angle / scale;
        const active: number = u > 0.6 ? (u - 0.6) * scale : 0;
        return active > 0
          ? {
              vertices: new Int32Array([2]),
              shifts: new Float64Array([0, active, 0]),
            }
          : { vertices: new Int32Array(0), shifts: new Float64Array(0) };
      };
      const refined = AutoMovieGeometryImplicitSkinning.bakeInBetweens({
        from: 0,
        to: scale,
        tolerance: 1e-3 * scale,
        limit: 8,
        sample: kink,
      });
      assert.ok(refined.length > 2 && refined.length <= 8);
      for (let i: number = 1; i < refined.length; ++i)
        assert.ok(refined[i]!.angle > refined[i - 1]!.angle);

      // Lockstep batch matches single-spec baking identically.
      const batch = AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch(
        [
          { from: 0, to: scale, tolerance: 1e-3 * scale, limit: 8 },
          { from: -scale, to: scale, tolerance: 1e-6 * scale, limit: 2 },
        ],
        (requests) =>
          requests.map((req) =>
            req.specIndex === 0
              ? kink(req.angle)
              : {
                  vertices: new Int32Array([0]),
                  shifts: new Float64Array([req.angle * req.angle, 0, 0]),
                },
          ),
      );
      assert.equal(batch.length, 2);
      assert.deepEqual(
        batch[0]!.map((s) => s.angle),
        refined.map((s) => s.angle),
      );
      assert.equal(batch[1]!.length, 2);
      assert.deepEqual(batch[0], refined);
      for (const row of refined) {
        const requested = kink(row.angle);
        assert.deepEqual(row.vertices, requested.vertices);
        assert.deepEqual(row.shifts, requested.shifts);
      }
      for (let i = 1; i < refined.length; ++i) {
        const a = refined[i - 1]!, b = refined[i]!;
        const midpoint = (a.angle + b.angle) / 2;
        const line = ((a.shifts[1] ?? 0) + (b.shifts[1] ?? 0)) / 2;
        const miss = Math.abs(line - (kink(midpoint).shifts[1] ?? 0));
        assert.ok(miss <= 1e-3 * scale || refined.length === 8);
      }
      const [start, end] = batch[1]!;
      assert.equal(start!.angle, -scale);
      assert.equal(end!.angle, scale);
      assert.ok((start!.shifts[0]! + end!.shifts[0]!) / 2 > 1e-6 * scale);
    }

    // Empty batch -> []; non-increasing or overflowing ranges throw.
    assert.deepEqual(
      AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch([], () => []),
      [],
    );
    for (const [from, to] of [
      [1, 1],
      [2, 1],
      [-Number.MAX_VALUE, Number.MAX_VALUE],
      [Number.MIN_VALUE, 0],
      [0, Number.POSITIVE_INFINITY],
    ] as const) {
      assert.throws(() =>
        AutoMovieGeometryImplicitSkinning.bakeInBetweens({
          from,
          to,
          tolerance: 1e-3,
          limit: 4,
          sample: () => ({
            vertices: new Int32Array(0),
            shifts: new Float64Array(0),
          }),
        }),
      );
    }
  });

  test("fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales", (): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const makeBoxCloud = (
      cx: number,
      cy: number,
      cz: number,
      r: number,
    ): { positions: number[]; normals: number[]; indices: number[] } => {
      // Octahedron + axis midpoint ring (14 vertices, 24 outward triangles)
      const pts: readonly [number, number, number][] = [
        [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r],
        [r * 0.7, r * 0.7, 0], [-r * 0.7, r * 0.7, 0], [r * 0.7, -r * 0.7, 0], [-r * 0.7, -r * 0.7, 0],
        [0, r * 0.7, r * 0.7], [0, -r * 0.7, r * 0.7], [0, r * 0.7, -r * 0.7], [0, -r * 0.7, -r * 0.7],
      ];
      const positions: number[] = [];
      const normals: number[] = [];
      for (const [dx, dy, dz] of pts) {
        const len: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
        positions.push(cx + dx, cy + dy, cz + dz);
        normals.push(dx / len, dy / len, dz / len);
      }
      return { positions, normals, indices: [] };
    };

    for (const scale of [0.1, 1]) {
      const r: number = 0.05 * scale;
      const sep: number = 0.2 * scale;
      const a = makeBoxCloud(0, 0, 0, r);
      const b = makeBoxCloud(0, 0, sep, r);
      const countA: number = a.positions.length / 3;
      const restPositions: number[] = [...a.positions, ...b.positions];
      const restNormals: number[] = [...a.normals, ...b.normals];
      const vertsA: number[] = Array.from({ length: countA }, (_: unknown, i: number): number => i);
      const vertsB: number[] = Array.from({ length: countA }, (_: unknown, i: number): number => countA + i);

      const regionA: IAutoMovieImplicitRegion | null =
        AutoMovieGeometryImplicitSkinning.fitRegion(
          restPositions,
          restNormals,
          vertsA,
          null,
          [false, false],
          14,
        );
      const regionB: IAutoMovieImplicitRegion | null =
        AutoMovieGeometryImplicitSkinning.fitRegion(
          restPositions,
          restNormals,
          vertsB,
          [0, 0, sep - r, 0, 0, sep + r],
          [false, false],
          14,
        );
      assert.ok(regionA !== null && regionB !== null);

      const restBones: IAutoMovieResolvedBone[] = [
        { bone: "a", localRotation: still, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: still },
        { bone: "b", localRotation: still, worldPosition: { x: 0, y: 0, z: sep }, worldRotation: still },
      ];
      const vertexRegions: Int32Array = new Int32Array(2 * countA);
      vertexRegions.fill(1, countA);

      // Shared region index
      const index = AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
        regions: [regionA!, regionB!],
        restPositions,
        vertexRegions,
        deviation: 1e-3 * scale,
      });
      assert.equal(index.membersOf!(0).length, countA);
      assert.equal(index.membersOf!(1).length, countA);

      // prepareContact: zero shift at rest, nonzero separation when pushed into overlap
      const projectContact = AutoMovieGeometryImplicitSkinning.prepareContact({
        regions: [regionA!, regionB!],
        carriers: [0, 1],
        restBones,
        restPositions,
        vertexRegions,
        pairs: [[0, 1]],
        clearance: 1e-3 * scale,
        deviation: 1e-3 * scale,
      });
      const atRest = projectContact(restBones, restPositions);
      assert.equal(atRest.vertices.length, 0);

      const overlappingBones: IAutoMovieResolvedBone[] = [
        restBones[0]!,
        { bone: "b", localRotation: still, worldPosition: { x: 0, y: 0, z: 0.5 * r }, worldRotation: still },
      ];
      const pushedPositions: number[] = restPositions.slice();
      for (let i: number = countA; i < 2 * countA; ++i)
        pushedPositions[3 * i + 2] = pushedPositions[3 * i + 2]! - (sep - 0.5 * r);
      const pushed = projectContact(overlappingBones, pushedPositions);
      assert.ok(pushed.vertices.length > 0);
      assert.ok(pushed.shifts.every((v: number): boolean => Number.isFinite(v)));

      // prepareMeshContact: both instantiate() and instantiatePositions() agree and work with shared index
      const mesh: IAutoMovieMesh = {
        positions: restPositions,
        normals: restNormals,
        uvs: null,
        indices: null,
        skin: {
          method: "linear",
          joints: ["a", "b"],
          influences: 2,
          boneIndices: Array.from({ length: 2 * countA }, (_: unknown, i: number): number[] =>
            i < countA ? [0, 0] : [1, 0],
          ).flat(),
          weights: Array.from({ length: 2 * countA }, (): number[] => [1, 0]).flat(),
        },
        contact: {
          regions: [regionA!, regionB!],
          carriers: ["a", "b"],
          vertexRegions: Array.from(vertexRegions),
          pairs: [[0, 1]],
          clearance: 1e-3 * scale,
        },
      };
      const meshContact = AutoMovieGeometryImplicitSkinning.prepareMeshContact(mesh, restBones, { index });
      const sparse = meshContact.instantiate()(overlappingBones);
      assert.ok(sparse.vertices.length > 0);
      const placement = meshContact.instantiatePositions();
      const placedBuf: Float64Array = new Float64Array(restPositions.length);
      placement.skin(restBones, placedBuf);
      assert.ok(Math.abs(placedBuf[0]! - restPositions[0]!) <= 1e-12);
      placement.skin(overlappingBones, placedBuf);
      const expected = placedBuf.slice();
      sparse.vertices.forEach((id, i) => {
        for (let k = 0; k < 3; ++k)
          expected[3 * id + k]! += sparse.shifts[3 * i + k]!;
      });
      placement.project(overlappingBones, placedBuf);
      for (let i = 0; i < placedBuf.length; ++i)
        assert.ok(Math.abs(placedBuf[i]! - expected[i]!) <= 1e-12 * scale);
      const front = 3 * 4 + 2;
      const back = 3 * (countA + 5) + 2;
      assert.ok(placedBuf[back]! - placedBuf[front]! > pushedPositions[back]! - pushedPositions[front]!);
      // Neither pole belongs to an indexed face that can arrest the projection.
      const gap = placedBuf[back]! - placedBuf[front]!;
      assert.ok(gap >= 1e-3 * scale, `opposing poles leave only ${gap} metres`);
      assert.ok(placedBuf.every((v: number): boolean => Number.isFinite(v)));
    }

    // No-value & refusal cases: < 4 vertices -> null; nonpositive/Inf deviation; negative clearance; missing contact/skin
    assert.equal(
      AutoMovieGeometryImplicitSkinning.fitRegion([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2], null, [false, false], 3),
      null,
    );
    assert.throws(() =>
      AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
        regions: [],
        restPositions: [],
        vertexRegions: [],
        deviation: Number.POSITIVE_INFINITY,
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryImplicitSkinning.prepareContact({
        regions: [],
        carriers: [],
        restBones: [],
        restPositions: [],
        vertexRegions: [],
        pairs: [],
        clearance: -Number.MIN_VALUE,
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        { positions: [0, 0, 0], normals: null, uvs: null, indices: null, skin: null },
        [],
      ),
    );
  });
});

test("prepares only demanded skin regions and reuses a refitted winding tree", () => {
  for (const n of [8, 16]) {
    const field: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0], alphas: [1], betas: [0, 0, 0], radius: 1, bounds: [-1, -1, -1, 1, 1, 1],
    };
    const points = Array.from({ length: n }, (_, i) => [
      4 * i, 0, 0, 4 * i + 1, 0, 0, 4 * i, 1, 0, 4 * i, 0, 1,
    ]).flat();
    const faces = Array.from({ length: n }, (_, i) =>
      [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3].map((v) => v + 4 * i)).flat();
    let reads = 0, scans = 0, grids = 0;
    const input = {
      regions: [field, field, field], restPositions: points, indices: faces,
      vertexRegions: Array.from({ length: 4 * n }, (_, i) => +(i >= 2 * n)), deviation: 0.1,
    };
    const index = AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
      ...input,
      regions: input.regions.map(() => ({ ...field, get centres() { ++grids; return field.centres; } })),
      restPositions: new Proxy(points, { get(values, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(values, key, receiver);
      } }),
      indices: new Proxy(faces, { get(values, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++scans;
        return Reflect.get(values, key, receiver);
      } }),
    });
    assert.deepEqual([reads, scans, grids], [0, 0, 0]);
    assert.equal(index.restSurfaceOf(2), null);
    assert.equal(index.geodesicToPartner(0, 1), null);
    assert.equal(index.geodesicToPartner(1, 0), null);
    assert.deepEqual([reads, scans, grids], [0, 2 * faces.length, 0]);
    const factory = index.surfaceFactoryOf(0)!;
    const rest = index.restSurfaceOf(0)!;
    const built = reads;
    assert.ok(built > 0);
    const posed = factory();
    for (const shift of [0, 2, 0]) {
      const positions = points.map((value, k) => k % 3 ? value : value + shift);
      const fresh = AutoMovieGeometryImplicitSkinning.prepareRegionIndex(input).surfaceFactoryOf(0)!();
      fresh.refit(positions);
      posed.refit(positions);
      assert.equal(index.surfaceFactoryOf(0), factory);
      assert.equal(index.restSurfaceOf(0), rest);
      assert.equal(rest.signedDistance(0.125, 0.125, 0.125, points), -0.125);
      for (const x of [0.125, 2.125, 4.125]) {
        const distance = posed.signedDistance(x, 0.125, 0.125, positions);
        assert.equal(distance, fresh.signedDistance(x, 0.125, 0.125, positions));
      }
      assert.deepEqual([reads, scans, grids], [built, 2 * faces.length, 1]);
    }
  }
});

test("retries failed skin preparations without publishing an incomplete index", () => {
  const field: IAutoMovieImplicitRegion = {
    centres: [0, 0, 0], alphas: [1], betas: [0, 0, 0], radius: 1, bounds: [-1, -1, -1, 1, 1, 1],
  };
  let fail = true;
  const index = AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
    regions: [field], vertexRegions: [0, 0, 0], restPositions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: { length: 3, get 0() { if (fail) throw new Error("interrupted"); return 0; }, 1: 1, 2: 2 },
    deviation: 0.1,
  });
  assert.throws(() => index.surfaceFactoryOf(0), /interrupted/u);
  fail = false;
  assert.deepEqual(index.regionTrisOf(0), Int32Array.of(0, 1, 2));
  const surface = index.restSurfaceOf(0);
  assert.ok(surface && surface.open);
});
