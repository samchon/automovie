import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { boneHeat } from "./boneHeat";

/** Simple closed tetrahedron mesh with two disjoint option. */
function tetrahedron(shiftX: number = 0): {
  vertices: IAutoMovieVector3[];
  triangles: number[];
} {
  const vertices: IAutoMovieVector3[] = [
    { x: shiftX + 0, y: 0, z: 0 },
    { x: shiftX + 1, y: 0, z: 0 },
    { x: shiftX + 0.5, y: 1, z: 0 },
    { x: shiftX + 0.5, y: 0.5, z: 1 },
  ];
  const triangles: number[] = [
    0, 2, 1,
    0, 1, 3,
    1, 2, 3,
    2, 0, 3,
  ];
  return { vertices, triangles };
}

describe("boneHeat", () => {
  test("a square divided along its diagonal follows the nearer bar by inverse squared distance", () => {
    const result = boneHeat({
      vertices: [
        { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
        { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 },
      ],
      triangles: [0, 1, 2, 0, 2, 3],
      bones: [
        [[{ x: 0, y: 0, z: -0.5 }, { x: 0, y: 1, z: -0.5 }]],
        [[{ x: 1, y: 0, z: -1 }, { x: 1, y: 1, z: -1 }]],
      ],
      tolerance: 1e-9,
      sees: () => true,
    });
    // Boundary edges conduct 1/2 each and the right angles give the diagonal
    // zero conductance. Areas are (2,1,2,1)/6 and distances (1/2,1,1,1/2).
    // In sixths the system has diagonal (14,7,8,10), cyclic off-diagonals
    // -3 and right side (8,0,0,4) for the first bar.
    assert.deepEqual(result.blind, []);
    for (const [i, numerator] of [1964, 1356, 1200, 1844].entries()) {
      assert.ok(Math.abs(result.weights[0]![i]! - numerator / 2237) < 1e-9);
      assert.ok(Math.abs(result.weights[1]![i]! - (2237 - numerator) / 2237) < 1e-9);
    }
  });

  test.each([false, true])("a new hold warms a blind piece without another search, with an earlier hold %s", (pinned): void => {
    const vertices: IAutoMovieVector3[] = [0, 4].flatMap((x) => [
      { x, y: 0, z: 0 }, { x: x + 1, y: 0, z: 0 }, { x, y: 1, z: 0 },
    ]);
    const triangles: number[] = [0, 1, 2, 3, 4, 5];
    const bones = [-1, 1].map((z) => {
      const end: IAutoMovieVector3 = { x: 0, y: 0, z };
      return [[end, end]] as const;
    });
    const held = new Map<number, ReadonlyMap<number, number>>();
    if (pinned) held.set(0, new Map([[0, 1]]));
    const more = new Map([[3, new Map([[1, 1]])]]);
    if (pinned) more.set(0, new Map([[1, 1]]));
    const rays: number[] = [];
    const input = {
      vertices, triangles, bones, held, tolerance: 1e-9,
      sees: (v: number): boolean => {
        rays.push(v);
        return v < 3;
      },
    };
    const before = boneHeat(input);
    const after = boneHeat({ ...input, held: new Map([...more, ...held]) });
    assert.deepEqual(before.blind, [3]);
    assert.deepEqual(after.blind, []);
    assert.equal(rays.length, pinned ? 18 : 22);
    rays.length = 0;
    const result = boneHeat({
      ...input,
      holdMore: (open) => {
        assert.deepEqual(open, before);
        return more;
      },
    });
    assert.deepEqual(result, after);
    assert.deepEqual(rays, triangles.slice(pinned ? 1 : 0).flatMap((i) => [i, i]));
  });

  test("rechecks the blocker for each ray and keeps visible ties and blind pieces", (): void => {
    // A free point below a triangle sees past its two sides at equal distances.
    const mesh = {
      positions: [-1, -1, 1, 1, -1, 1, 0, 1, 1, 0, 0, 0],
      indices: [0, 1, 2],
    };
    const held = new Map([0, 1, 2].map((i: number) => [i, new Map([[0, 1]])] as const));
    const caster = createMeshRayCaster({ ...mesh, normals: null, uvs: null, skin: null });
    const hidden: number[] = Array.from({ length: 16 }, (_, i: number): number => i / 16);
    for (const visible of [[], [3, -3]]) {
      const bones = [...hidden, ...visible].map((x: number) => {
        const point: IAutoMovieVector3 = { x, y: 0, z: 2 };
        return [[point, point]] as const;
      });
      const reference = AutoMovieGeometrySkinning.weighBones(mesh, bones, held, undefined, {
        blocked: (o, d, max, min): boolean => caster.blocked(o, d, max, min),
      });
      let rays: number = 0;
      const actual = AutoMovieGeometrySkinning.weighBones(mesh, bones, held, undefined, {
        blocked: (...args): boolean => {
          ++rays;
          return caster.blocked(...args);
        },
      });
      assert.deepEqual(actual, reference);
      assert.deepEqual(actual.blind, visible.length === 0 ? [3] : []);
      assert.equal(rays, 1 + visible.length);
    }

    // Switch from the first face to the second, repeat the second, then
    // look clear of both at two equally distant bars.
    const pair = {
      positions: [
        -3, -1, 1, -1, -1, 1, -2, 1, 1,
        1, -1, 1, 3, -1, 1, 2, 1, 1,
        0, 0, 0,
      ],
      indices: [0, 1, 2, 3, 4, 5],
    };
    const pinned = new Map(
      pair.indices.map((i: number) => [i, new Map([[0, 1]])] as const),
    );
    const both = createMeshRayCaster({ ...pair, normals: null, uvs: null, skin: null });
    const bars = [-4, 4, 4.1, 6, -6].map((x: number) => {
      const point: IAutoMovieVector3 = { x, y: 0, z: 2 };
      return [[point, point]] as const;
    });
    const direct = AutoMovieGeometrySkinning.weighBones(pair, bars, pinned, undefined, {
      blocked: (o, d, max, min): boolean => both.blocked(o, d, max, min),
    });
    let full: number = 0;
    let corners: number = 0;
    const indices: number[] = new Proxy(pair.indices, {
      get(target: number[], key: string | symbol): unknown {
        if (full > 0 && typeof key === "string" && /^\d+$/u.test(key)) ++corners;
        return Reflect.get(target, key);
      },
    });
    const reused = AutoMovieGeometrySkinning.weighBones({ ...pair, indices }, bars, pinned, undefined, {
      blocked: (...args): boolean => {
        ++full;
        return both.blocked(...args);
      },
    });
    assert.deepEqual(reused, direct);
    assert.deepEqual(reused.blind, []);
    assert.equal(full, 4);
    assert.equal(corners, 6);
  });

  test("computes partition of unity, symmetric splits, multi-bar ties, held shares, cold islands, and rejects empty bones", () => {
    const { vertices, triangles } = tetrahedron(0);
    // Reject empty bones.
    assert.throws(
      () => boneHeat({ vertices, triangles, bones: [[]], tolerance: 1e-9, sees: () => true }),
      /needs a bone/,
    );

    // Two bars on bone 0 tied equidistantly with one bar on bone 1 at the centre of the base.
    const tied = boneHeat({
      vertices,
      triangles,
      bones: [
        [
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
        ],
        [
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
        ],
      ],
      tolerance: 1e-9,
      sees: () => true,
    });
    assert.deepEqual(tied.blind, []);
    // Bone 0 and bone 1 are equidistant (each counts once per bone, not per bar): exact 0.5 / 0.5 split!
    for (let v: number = 0; v < vertices.length; ++v) {
      assert.ok(Math.abs(tied.weights[0]![v]! - 0.5) <= 1e-11);
      assert.ok(Math.abs(tied.weights[1]![v]! - 0.5) <= 1e-11);
    }

    // Held vertex keeps exact shares; permutation of bones permutes output weights covariantly.
    const held: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 0.25], [1, 0.75]])],
    ]);
    const bonesAB: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.2, y: 0.2, z: 0.2 }, { x: 0.3, y: 0.2, z: 0.2 }]],
      [[{ x: 0.7, y: 0.2, z: 0.2 }, { x: 0.8, y: 0.2, z: 0.2 }]],
    ];
    const ab = boneHeat({ vertices, triangles, bones: bonesAB, tolerance: 1e-9, sees: () => true, held });
    const heldBA: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 0.75], [1, 0.25]])],
    ]);
    const ba = boneHeat({
      vertices,
      triangles,
      bones: [bonesAB[1]!, bonesAB[0]!],
      tolerance: 1e-9,
      sees: () => true,
      held: heldBA,
    });
    assert.ok(Math.abs(ab.weights[0]![0]! - 0.25) <= 1e-12);
    assert.ok(Math.abs(ab.weights[1]![0]! - 0.75) <= 1e-12);
    for (let v: number = 0; v < vertices.length; ++v) {
      assert.ok(Math.abs(ab.weights[0]![v]! - ba.weights[1]![v]!) <= 1e-12);
      assert.ok(Math.abs(ab.weights[1]![v]! - ba.weights[0]![v]!) <= 1e-12);
    }

    // Disconnected cold island (vertices 4..7 cannot see any bone) reports one blind representative.
    const second = tetrahedron(10);
    const twoVerts: IAutoMovieVector3[] = [...vertices, ...second.vertices];
    const twoTris: number[] = [...triangles, ...second.triangles.map((i) => i + 4)];
    const withCold = boneHeat({
      vertices: twoVerts,
      triangles: twoTris,
      bones: bonesAB,
      tolerance: 1e-9,
      sees: (v) => v < 4,
    });
    assert.deepEqual(withCold.blind, [4]);
  });

  test("reads triangle indices 3*T times, bar endpoints <= 9*B times independent of V, and minimizes sees calls", () => {
    // Subdivide a grid into V = 25 vertices, T = 32 triangles.
    const vertices: IAutoMovieVector3[] = [];
    for (let j: number = 0; j < 5; ++j)
      for (let i: number = 0; i < 5; ++i) vertices.push({ x: i, y: j, z: 0 });
    const rawTris: number[] = [];
    for (let j: number = 0; j < 4; ++j)
      for (let i: number = 0; i < 4; ++i) {
        const a: number = j * 5 + i;
        rawTris.push(a, a + 1, a + 6, a, a + 6, a + 5);
      }
    const T: number = rawTris.length / 3;
    let triReads: number = 0;
    const countedTris: readonly number[] = new Proxy(rawTris, {
      get(target: number[], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++triReads;
        return Reflect.get(target, prop, receiver);
      },
    });

    let barScalarReads: number = 0;
    const trackPt = (x: number, y: number, z: number): IAutoMovieVector3 => ({
      get x(): number { ++barScalarReads; return x; },
      get y(): number { ++barScalarReads; return y; },
      get z(): number { ++barScalarReads; return z; },
    });
    const rawBars: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[trackPt(0.5, 2, 0.2), trackPt(0.5, 2, 0.8)]],
      [[trackPt(2.5, 2, 0.2), trackPt(2.5, 2, 0.8)]],
      [[trackPt(4.5, 2, 0.2), trackPt(4.5, 2, 0.8)]],
    ];
    const B: number = rawBars.length;
    const held: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 1]])],
      [24, new Map([[2, 1]])],
    ]);

    // Case 1: Unique visible nearest bar -> 1 sees call per free vertex, 0 for held vertices.
    let seesCalls: number = 0;
    const capturedPoints: [number, number, number][] = [];
    const seenVerts: Set<number> = new Set();
    boneHeat({
      vertices,
      triangles: countedTris,
      bones: rawBars,
      tolerance: 1e-9,
      held,
      sees: (v, point) => {
        ++seesCalls;
        seenVerts.add(v);
        // Capture immediately because scratchPoint is reused across calls.
        capturedPoints.push([point.x, point.y, point.z]);
        return true;
      },
    });
    assert.equal(triReads, 3 * T);
    assert.ok(barScalarReads <= 9 * B, `${barScalarReads} > ${9 * B}`);
    assert.equal(seesCalls, vertices.length - held.size);
    assert.equal(seenVerts.has(0), false);
    assert.equal(seenVerts.has(24), false);
    assert.equal(capturedPoints.length, seesCalls);

    // Case 2: Nearest bar hidden (bone 0 hidden), next visible -> <= B sees calls per free vertex.
    let hiddenSees: number = 0;
    const hiddenRes = boneHeat({
      vertices,
      triangles: rawTris,
      bones: [
        [[{ x: 0.5, y: 2, z: 0.2 }, { x: 0.5, y: 2, z: 0.8 }]],
        [[{ x: 2.5, y: 2, z: 0.2 }, { x: 2.5, y: 2, z: 0.8 }]],
        [[{ x: 4.5, y: 2, z: 0.2 }, { x: 4.5, y: 2, z: 0.8 }]],
      ],
      tolerance: 1e-9,
      held,
      sees: (_, _point, bone) => {
        ++hiddenSees;
        return bone !== 0;
      },
    });
    assert.ok(hiddenSees <= (vertices.length - held.size) * B);
    // Bone 0 has weight 0 at vertex 24 (held) and decreases across free vertices since it is hidden.
    assert.equal(hiddenRes.blind.length, 0);
  });

  test("preserves exact ordered sees calls on ties and occlusion via heap extraction and reuses prepared rayCaster", () => {
    const { vertices, triangles } = tetrahedron(0);
    // 16 bones: bone 0 is closest at distance 0.1 (occluded), bones 1 and 2 tie at distance 0.2
    // (bone 1 occluded, bone 2 visible -> fixes least = 0.2), bones 3..15 sit farther away.
    // Stable `(distance^2, index)` heap must visit bone 0 -> bone 1 -> bone 2 and stop before 3..15.
    const bones: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.5, y: 0.5, z: 0.1 }, { x: 0.5, y: 0.5, z: 0.1 }]],
      [[{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }]],
      [[{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }]],
      ...Array.from({ length: 13 }, (_, k): [IAutoMovieVector3, IAutoMovieVector3][] => [
        [{ x: 0.5, y: 0.5, z: 2 + k }, { x: 0.5, y: 0.5, z: 2 + k }],
      ]),
    ];
    const callsByVertex: number[][] = Array.from({ length: vertices.length }, () => []);
    const heapResult = boneHeat({
      vertices,
      triangles,
      bones,
      tolerance: 1e-9,
      sees: (v, _point, bone) => {
        callsByVertex[v]!.push(bone);
        return bone >= 2;
      },
    });
    // For vertex 0..2 on z = 0: nearest is bone 0 (z=0.1, occluded), then exact tie bone 1 (occluded)
    // followed by bone 2 (visible) — must NEVER probe bones 3..15!
    assert.deepEqual(callsByVertex[0], [0, 1, 2]);
    assert.deepEqual(callsByVertex[1], [0, 1, 2]);
    assert.deepEqual(callsByVertex[2], [0, 1, 2]);
    assert.equal(heapResult.blind.length, 0);

    // Verify AutoMovieGeometrySkinning.weighBones forwards a prebuilt rayCaster without rebuilding.
    const positions: number[] = vertices.flatMap((v) => [v.x, v.y, v.z]);
    const mesh = { positions, indices: triangles, normals: null, uvs: null, skin: null };
    const caster = createMeshRayCaster(mesh);
    let blockedCalls: number = 0;
    const trackedCaster: Pick<IAutoMovieDetailedMeshRayCaster, "blocked"> = {
      blocked(origin, direction, maxDistance, minDistance): boolean {
        ++blockedCalls;
        return caster.blocked(origin, direction, maxDistance, minDistance);
      },
    };
    const twoBones: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.4, y: 0.4, z: 0.25 }, { x: 0.6, y: 0.4, z: 0.25 }]],
      [[{ x: 0.5, y: 0.6, z: 0.25 }, { x: 0.5, y: 0.7, z: 0.25 }]],
    ];
    const direct = AutoMovieGeometrySkinning.weighBones(mesh, twoBones);
    const reused = AutoMovieGeometrySkinning.weighBones(
      mesh,
      twoBones,
      undefined,
      undefined,
      trackedCaster,
    );
    assert.ok(blockedCalls > 0, "expected prebuilt rayCaster.blocked to be invoked");
    assert.deepEqual(reused.blind, direct.blind);
    assert.deepEqual(reused.weights, direct.weights);
  });

  test("Separate visible bone searches from weighted joint lookups", () => {
    const work: [number, number, number, number][] = [];
    for (const count of [32, 64]) {
      const { vertices, triangles } = tetrahedron();
      const copies = count / 8;
      const mesh = {
        positions: Array.from({ length: copies }, () => vertices.flatMap((p) => [p.x, p.y, p.z])).flat(),
        indices: Array.from({ length: copies }, (_, i) => triangles.map((v) => 4 * i + v)).flat(),
      };
      const bars = Array.from({ length: count }, (_, i) => {
        const x = i < 2 ? 0.375 + i / 4 : 10 + i;
        return [{ x, y: 0.375, z: 0.25 }, { x: x + 1 / 16, y: 0.375, z: 0.25 }] as const;
      });
      const joints = Array.from({ length: count + 1 }, (_, i) => ({
        at: { x: i ? 20 + i : 0.25, y: 0.125, z: 0.125 }, radius: 1 / 128, growth: 1 / 4,
      }));
      const read = (n: number) => AutoMovieGeometrySkinning.weighBones(
        mesh, [[bars[0]!], bars.slice(1, n)], undefined, joints.slice(0, n + 1),
      );
      const direct = read(2);
      let projections = 0;
      let distances = 0;
      // Observe reads of packed squared lengths and radii, including setup.
      const Native = Float64Array;
      globalThis.Float64Array = new Proxy(Native, {
        construct(target, args) {
          const data = Reflect.construct(target, args) as Float64Array;
          if (data.length !== count && data.length !== count + 1) return data;
          return new Proxy(data, {
            get(buffer, key) {
              if (typeof key === "string" && /^\d+$/u.test(key)) {
                if (buffer.length === count && buffer[0] === 1 / 256) ++projections;
                if (buffer.length === count + 1 && buffer[0] === 1 / 128) ++distances;
              }
              const value = Reflect.get(buffer, key, buffer);
              return typeof value === "function" ? value.bind(buffer) : value;
            },
          });
        },
      });
      try {
        assert.deepEqual(read(count), direct);
        work.push([projections, distances, count, copies * 4]);
        projections = distances = 0;
        // Place the other near bar and the closest joint last. A search
        // over consecutive declaration groups would visit the distant rows.
        bars.push(bars.splice(1, 1)[0]!);
        joints.reverse();
        assert.deepEqual(read(count), direct);
      } finally {
        globalThis.Float64Array = Native;
      }
      work.push([projections, distances, count, copies * 4]);
    }
    for (const [projections, distances, count, vertices] of work) {
      assert.ok(projections >= vertices && projections <= count + 8 * vertices, JSON.stringify(work));
      assert.ok(distances >= vertices && distances <= count + 1 + 8 * vertices, JSON.stringify(work));
    }
  });

  test("a hidden nearest group cannot hide deferred visible bars or inclusive ties", () => {
    for (const count of [16, 32]) {
      const { vertices, triangles } = tetrahedron();
      const copies = 2;
      const run = (visible: boolean) => {
        const calls: number[][] = Array.from({ length: copies * 4 }, () => []);
        const result = boneHeat({
          vertices: [...vertices, ...vertices],
          triangles: [...triangles, ...triangles.map((v) => v + 4)],
          bones: Array.from({ length: count }, (_, i) => {
            const p = { x: i === 0 ? 2 : i >= count - 2 ? 5 : 10 + i, y: 0, z: 0 };
            return [[p, p] as const];
          }),
          tolerance: 1e-9,
          sees: (vertex, _point, bone) => {
            calls[vertex]!.push(bone);
            return visible && bone >= count - 2;
          },
        });
        for (const call of calls) {
          assert.deepEqual(call.slice(0, 3), [0, count - 2, count - 1]);
          assert.equal(call.length, visible ? 3 : count);
        }
        assert.deepEqual(result.blind, visible ? [] : [0, 4]);
        for (let v = 0; v < copies * 4; ++v) {
          assert.equal(result.weights[0]![v], visible ? 0 : 1);
          assert.equal(result.weights[count - 1]![v], visible ? 0.5 : 0);
        }
        return result;
      };
      const first = run(true);
      run(false);
      assert.deepEqual(run(true), first);
    }
  });

  test("a shared endpoint casts one ray per vertex and keeps each bone's heat", () => {
    const { vertices, triangles } = tetrahedron();
    const mesh = { positions: vertices.flatMap(({ x, y, z }) => [x, y, z]), indices: triangles };
    const joint: IAutoMovieVector3 = { x: 0.5, y: 0.375, z: 0.25 };
    const next: IAutoMovieVector3 = { ...joint, x: joint.x + Number.EPSILON };
    const run = (last: IAutoMovieVector3, blocked: boolean): number => {
      let rays: number = 0;
      const bones: [IAutoMovieVector3, IAutoMovieVector3][][] = [
        [[joint, joint]], [[joint, joint]], [[last, last]],
      ];
      const actual = AutoMovieGeometrySkinning.weighBones(mesh, bones, undefined, undefined, {
        blocked: (): boolean => {
          ++rays;
          return blocked;
        },
      });
      const reference = boneHeat({
        vertices, triangles, bones, tolerance: meshWeldDistance(mesh.positions), sees: () => !blocked,
      });
      assert.deepEqual(actual, reference);
      return rays;
    };
    for (const blocked of [false, true]) {
      assert.equal(run(joint, blocked), vertices.length);
      assert.equal(run(next, blocked), 2 * vertices.length);
    }
  });

  test("ignores collinear 1-ULP zero-area sliver triangles without exploding cotangent weights", () => {
    const { vertices, triangles } = tetrahedron(0);
    // Append a collinear midpoint along edge (0, 1) shifted by 1 ULP in y, producing a
    // near-zero cross product (~1e-16) that would inject ~1e16 cotangent weights if unguarded.
    const sliverVerts: IAutoMovieVector3[] = [
      ...vertices,
      { x: 0.5, y: Number.EPSILON / 2, z: 0 },
    ];
    const sliverTris: number[] = [
      ...triangles,
      0, 4, 1,
      0, 4, 3,
      4, 1, 3,
    ];
    const bones: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.25, y: 0.25, z: 0.2 }, { x: 0.35, y: 0.25, z: 0.2 }]],
      [[{ x: 0.65, y: 0.25, z: 0.2 }, { x: 0.75, y: 0.25, z: 0.2 }]],
    ];
    const result = boneHeat({
      vertices: sliverVerts,
      triangles: sliverTris,
      bones,
      tolerance: 1e-9,
      sees: () => true,
    });
    assert.deepEqual(result.blind, []);
    for (let v: number = 0; v < sliverVerts.length; ++v) {
      const w0: number = result.weights[0]![v]!;
      const w1: number = result.weights[1]![v]!;
      assert.ok(0 <= w0 && w0 <= 1 && 0 <= w1 && w1 <= 1);
      assert.ok(Math.abs(w0 + w1 - 1) <= 1e-12);
    }
  });

  test("each joint limits the heat by its own growth, and one without a growth limits the whole surface", () => {
    // The square of the first case. Only the second point lies nearer to the first joint than to its bar,
    // and the second joint holds every distance to half a metre.
    const near = { at: { x: 1, y: 0, z: 0 }, radius: 0.5, growth: 2 };
    const far = { at: { x: 40, y: 0, z: 0 }, radius: 0.5 };
    for (const [joints, expected] of [
      // In sixths the diagonal is (14, 10, 8, 10), and then (14, 10, 14, 10).
      [[near], [740 / 905, 339 / 905, 390 / 905, 701 / 905]],
      [[near, far], [11 / 14, 3 / 10, 3 / 14, 7 / 10]],
    ] as const) {
      const { weights } = boneHeat({
        vertices: [
          { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
          { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 },
        ],
        triangles: [0, 1, 2, 0, 2, 3],
        bones: [
          [[{ x: 0, y: 0, z: -0.5 }, { x: 0, y: 1, z: -0.5 }]],
          [[{ x: 1, y: 0, z: -1 }, { x: 1, y: 1, z: -1 }]],
        ],
        joints, tolerance: 1e-9, sees: () => true,
      });
      for (const [i, share] of expected.entries())
        assert.ok(Math.abs(weights[0]![i]! - share) < 1e-9, `point ${i}: ${weights[0]![i]}`);
    }
  });

  test("a search among many joints of different growths finds the narrowest one of each point", () => {
    type Joints = NonNullable<Parameters<typeof boneHeat>[0]["joints"]>;
    const { vertices, triangles } = tetrahedron();
    // The four points take 0.1, 0.3, 0.2 and 0.9 m, each from another joint. The last one has no growth.
    const narrow: Joints = [
      { at: { x: 0, y: 0, z: 0 }, radius: 0.1, growth: 2 },
      { at: { x: 1, y: 0, z: 0 }, radius: 0.3, growth: 0.5 },
      { at: { x: 0.5, y: 1, z: 0 }, radius: 0.2, growth: 1 },
      { at: { x: 10, y: 10, z: 10 }, radius: 0.9 },
    ];
    const wide = Array.from({ length: 16 }, (_, i) => ({
      at: { x: 20 + i, y: 0, z: 0 }, radius: 0.01, growth: 1,
    }));
    const read = (joints: Joints) => {
      const [left, right]: [IAutoMovieVector3, IAutoMovieVector3] = [{ x: -4, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }];
      return boneHeat({
        vertices: [...vertices, ...vertices], triangles: [...triangles, ...triangles.map((v) => v + 4)],
        bones: [[[left, left]], [[right, right]]], joints, tolerance: 1e-9, sees: () => true,
      });
    };
    // Four joints are read one by one, twenty through the bounds of their groups.
    const direct = read(narrow);
    const many = [...narrow, ...wide];
    assert.deepEqual(read(many), direct);
    assert.deepEqual(read(many.reverse()), direct);
    for (const left of narrow) assert.notDeepEqual(read(narrow.filter((one) => one !== left)), direct);
  });

  test("computes one triangle area per face on a 200-face heat problem (#8178)", () => {
    // 10 x 10 grid -> 121 vertices, 200 triangles.
    const cols: number = 10;
    const rows: number = 10;
    let vertexXReads: number = 0;
    const vertices: IAutoMovieVector3[] = [];
    for (let r: number = 0; r <= rows; ++r) {
      for (let c: number = 0; c <= cols; ++c) {
        const x: number = c * 0.1;
        const y: number = r * 0.1;
        vertices.push({
          get x(): number {
            ++vertexXReads;
            return x;
          },
          y,
          z: 0,
        });
      }
    }
    const triangles: number[] = [];
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const a: number = r * (cols + 1) + c;
        const b: number = a + 1;
        const d: number = a + (cols + 1);
        const e: number = d + 1;
        triangles.push(a, b, d, b, e, d);
      }
    }
    assert.equal(triangles.length / 3, 200);
    const bones: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.2, y: 0.5, z: 0.2 }, { x: 0.2, y: 0.5, z: 0.4 }]],
      [[{ x: 0.8, y: 0.5, z: 0.2 }, { x: 0.8, y: 0.5, z: 0.4 }]],
    ];
    const result = boneHeat({
      vertices,
      triangles,
      bones,
      tolerance: 1e-9,
      sees: () => true,
    });
    assert.equal(result.blind.length, 0);
    // Previously read each triangle's vertices 3x inside the corner loop (> 1800 reads just for
    // the Laplacian); single-area-per-face reads each triangle's 3 vertices once (3 * 200) plus
    // 1x per vertex in bind() (121) -> <= 850 total vertex.x reads.
    assert.ok(vertexXReads <= 850, `expected <= 850 vertex.x reads, got ${vertexXReads}`);
  });

  test("a face moved out of the way and back gives the point behind it to the near bone and to the far one again", (): void => {
    // A free point looks at one bone through the held face, and past its side at a farther one.
    const bones = [0.1, 3].map((x: number) => {
      const point: IAutoMovieVector3 = { x, y: 0, z: 2 };
      return [[point, point]] as const;
    });
    const held = new Map([0, 1, 2].map((i: number) => [i, new Map([[0, 1]])] as const));
    for (const [away, near] of [[0, 0], [10, 1], [0, 0]] as const) {
      const { weights, blind } = AutoMovieGeometrySkinning.weighBones({
        positions: [away - 1, -1, 1, away + 1, -1, 1, away, 1, 1, 0, 0, 0], indices: [0, 1, 2],
      }, bones, held);
      assert.deepEqual(blind, []);
      assert.ok(Math.abs(weights[0]![3]! - near) < 1e-12);
      assert.ok(Math.abs(weights[1]![3]! - 1 + near) < 1e-12);
    }
  });
});
