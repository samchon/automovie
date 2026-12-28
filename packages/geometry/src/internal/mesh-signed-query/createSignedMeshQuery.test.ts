import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

import { closestTriangleDistanceSquaredOracle } from "../test/engine/closestTriangleDistanceSquaredOracle";
import { createSignedVoxelUnion } from "../test/engine/createSignedVoxelUnion";
import { countArrayElements } from "../test/countArrayElements";
import { createSignedMeshQuery } from "./createSignedMeshQuery";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
type Plain<Indices> = Omit<IAutoMovieMesh, "positions" | "indices"> & { positions: number[]; indices: Indices };
const mesh = <Indices extends number[] | null>(positions: number[], indices: Indices): Plain<Indices> => ({ positions, normals: null, uvs: null, indices, skin: null });
const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= 1e-15), actual + " vs " + expected);

describe("createSignedMeshQuery", () => {
  test("keeps indexed surface fans distinct at contact and still rejects a shared nonmanifold vertex", () => {
    const options = { incidence: "indices", boundary: "closed" } as const;
    for (const rightFirst of [true, false]) {
      const touching = pairOfOctahedra(2, rightFirst);
      assert.throws(() => createSignedMeshQuery(touching), /disconnected surface fans/);
      const read = createSignedMeshQuery(touching, options);
      for (const x of [0, 2, 0]) close(read([x, 0, 0]).signedDistance, -1 / Math.sqrt(3));
      const hit = read([1, 0, 0]);
      assert.equal(hit.feature, "vertex");
      near(hit.normal, [rightFirst ? -1 : 1, 0, 0]);
      const [first, second] = Array.from({ length: 12 }, (_, i) => i)
        .filter((i) => touching.positions[3 * i] === 1);
      const joined = Array.from(touching.indices!, (i) => i === second ? first! : i);
      assert.throws(() => createSignedMeshQuery({ ...touching, indices: joined }, options), /disconnected surface fans/);
    }
  });

  test("keeps edge differences in binary64 for prepared float32 surfaces", () => {
    // Both endpoints are exact in binary32. Their difference 1 - 2^-26 is not.
    const x: number = 2 ** -26;
    const packed = new Float32Array([x, 0, 0, 1, 1, 0, x, 0, 1]);
    const source = mesh([], null);
    Object.defineProperty(source, "positions", { get: () => packed });
    const read = createSignedMeshQuery(source, { boundary: "open" });
    const unpacked = createSignedMeshQuery(mesh(Array.from(packed), null), { boundary: "open" });
    packed.fill(0);
    for (const point of [[0.5, 0, 0.25], [0, 0.5, 0.25], [1, 1, 0]])
      assert.deepEqual(read(point), unpacked(point));
    const hit = read([0.5, 0, 0.25]);
    assert.equal(hit.feature, "face");
    assert.ok(hit.normal[0]! > -hit.normal[1]!);
  });

  test("reads each input coordinate once regardless of vertex valence", () => {
    const source = octahedron();
    const counts = source.positions.map(() => 0);
    source.positions.forEach((value, index) => {
      Object.defineProperty(source.positions, index, {
        get(): number {
          ++counts[index]!;
          return value;
        },
      });
    });
    const read = createSignedMeshQuery(source);
    assert.deepEqual(counts, Array(18).fill(1));
    for (const x of [2, -2, 3, 2]) assert.equal(read([x, 0, 0]).distance, Math.abs(x) - 1);
    assert.deepEqual(counts, Array(18).fill(1));
  });

  test("reads source coordinates only during preparation and isolates changed geometry", () => {
    let reads: number = 0;
    const source = octahedron();
    const counted: IAutoMovieMesh = {
      ...source,
      get positions(): number[] {
        ++reads;
        return source.positions;
      },
    };
    const initial = createSignedMeshQuery(counted);
    assert.ok(reads > 0);
    source.positions.splice(0, source.positions.length, ...octahedron(4).positions);
    reads = 0;
    const moved = createSignedMeshQuery(counted);
    assert.ok(reads > 0);
    reads = 0;
    for (const x of [1.5, 2.5, 2, 1.5]) {
      assert.equal(initial([x, 0, 0]).signedDistance, x - 1);
      assert.equal(moved([x, 0, 0]).signedDistance, 3 - x);
    }
    assert.equal(reads, 0);
  });

  test("signs face distances negative inside and positive outside a closed cube", () => {
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    const inside = query([0.5, 0.375, 0.25]);
    assert.deepEqual([inside.distance, inside.signedDistance, inside.point, inside.normal, inside.triangle, inside.feature], [0.25, -0.25, [0.5, 0.375, 0], [0, 0, -1], 1, "face"]);
    const outside = query([0.25, 0.75, 3]);
    assert.deepEqual([outside.signedDistance, outside.point, outside.normal, outside.triangle, outside.feature], [2, [0.25, 0.75, 1], [0, 0, 1], 3, "face"]);
  });

  test("uses the summed face normal at an edge and the angle-weighted normal at a corner", () => {
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    const edge = query([2, 2, 0.5]);
    assert.deepEqual([edge.point, edge.feature], [[1, 1, 0.5], "edge"]);
    near([edge.distance], [Math.SQRT2]);
    near(edge.normal, [Math.SQRT1_2, Math.SQRT1_2, 0]);
    // Each face meets the corner at a right angle, so the three weights are equal.
    const corner = query([2, 2, 2]);
    assert.deepEqual([corner.point, corner.feature], [[1, 1, 1], "vertex"]);
    near([corner.signedDistance], [Math.sqrt(3)]);
    near(corner.normal, [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]);
  });

  test("answers independently of the previous query that seeds the search", () => {
    const fresh = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES))([0.9, 0.2, 0.6]);
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    query([0.25, 0.75, 3]);
    assert.deepEqual(query([0.9, 0.2, 0.6]), fresh);
  });

  test("admits an open sheet only when asked and reports its rim", () => {
    const sheet = mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], null);
    assert.throws(() => createSignedMeshQuery(sheet), /paired oppositely wound edges/);
    const query = createSignedMeshQuery(sheet, { boundary: "open" });
    const above = query([0.25, 0.25, 1]);
    assert.deepEqual([above.signedDistance, above.boundary], [1, false]);
    const beyond = query([-1, -1, 0]);
    assert.deepEqual([beyond.feature, beyond.boundary], ["vertex", true]);
    near([beyond.distance], [Math.SQRT2]);
  });

  test("refuses inconsistent winding, collinear triangles and fans joined at one vertex", () => {
    assert.throws(() => createSignedMeshQuery(mesh(CUBE, [0, 3, 2, ...CUBE_INDICES.slice(3)])), /paired oppositely wound edges/);
    assert.throws(() => createSignedMeshQuery(mesh([0, 0, 0, 1, 0, 0, 2, 0, 0], null), { boundary: "open" }), /nonzero normals/);
    // Two closed tetrahedra, one the point mirror of the other, share only the origin.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, -1, 0, 0, 0, -1, 0, 0, 0, -1];
    const indices: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 0, 4, 5, 0, 6, 4, 0, 5, 6, 4, 6, 5];
    assert.throws(() => createSignedMeshQuery(mesh(positions, indices)), /disconnected surface fans/);
  });

  test("closes the faces around triangles without area", () => {
    // A sharp ridge along y. Its upper face ends in
    // one edge from 0 to 4 and its lower one in two, joined by a flat triangle.
    const s: number = 0.5;
    const positions: number[] = [0, 0, 0, 0, 4, 0, 0, 1.5, 0, 4, 2, s, 4, 2, -s];
    const tip = createSignedMeshQuery(mesh(positions, [0, 3, 1, 0, 2, 4, 2, 1, 4, 0, 1, 2]), { boundary: "open" });
    assert.deepEqual(tip.flat, [3]);
    const whole = createSignedMeshQuery(mesh(positions.slice(), [0, 3, 1, 0, 1, 4]), { boundary: "open" });
    assert.deepEqual(whole.flat, []);
    for (const y of [0.5, 1, 1.5, 2, 3])
      for (const z of [-0.2, 0.2]) {
        const hit = tip([-0.1, y, z]);
        const plain = whole([-0.1, y, z]);
        near([hit.distance, hit.signedDistance, ...hit.normal], [plain.distance, plain.signedDistance, ...plain.normal]);
        assert.equal(hit.boundary, false);
      }
    // A corner given twice leaves its neighbours joined, and a sliver ten times
    // the weld distance high still has a side.
    assert.deepEqual(createSignedMeshQuery(mesh(CUBE, [...CUBE_INDICES, 0, 1, 1])).flat, [12]);
    const sliver = createSignedMeshQuery(mesh([0, 0, 0, 1, 0, 0, 0.5, 1e-11, 0], [0, 1, 2]), { boundary: "open" });
    assert.deepEqual([sliver.flat, sliver([0.5, 0.5e-11, 1]).feature, sliver([0.5, 1, 0]).feature], [[], "face", "vertex"]);
  });

  test("refuses an empty surface, a point without three coordinates and an overflowing extent", () => {
    assert.throws(() => createSignedMeshQuery(mesh(CUBE, [])), /nonempty surface/);
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    assert.throws(() => query([0, 0]), /XYZ coordinates/);
    assert.throws(() => query([1e200, 0, 0]), /must remain finite/);
  });
});

describe("createSignedMeshQuery witnesses", () => {
  test("distinguishes face, edge, vertex and surface witnesses and owns every hit", () => {
    const solid: IAutoMovieMesh = octahedron();
    const read = createSignedMeshQuery(solid);
    const normalScale: number = Math.sqrt(3);
    const face: number[] = [1 / 3, 1 / 3, 1 / 3];
    const cases: [number[], number[], number, IAutoMovieSignedMeshQueryHit["feature"]][] = [
      [[0.5, 0.5, 0.5], face, 0.5 / normalScale, "face"],
      [[0.2, 0.2, 0.2], face, -0.4 / normalScale, "face"],
      [[0.7, 0.7, 0], [0.5, 0.5, 0], Math.sqrt(0.08), "edge"],
      [[2, 0, 0], [1, 0, 0], 1, "vertex"],
    ];
    for (const [sample, expected, signed, feature] of cases) {
      const hit = read(sample);
      assert.equal(hit.feature, feature);
      hit.point.forEach((value: number, index: number) => close(value, expected[index]!));
      close(hit.signedDistance, signed);
      close(hit.distance, Math.abs(signed));
      close(Math.hypot(...hit.normal), 1);
    }
    close(read([0.25, 0.25, 0.5]).distance, 0);
    // Neither a returned hit nor the source mesh feeds a later query.
    const hit = read([2, 0, 0]);
    hit.point.fill(-200);
    hit.normal.fill(0);
    solid.positions.fill(400);
    solid.indices!.fill(0);
    const repeated = read([2, 0, 0]);
    close(repeated.signedDistance, 1);
    close(repeated.point[0]!, 1);
    close(Math.hypot(...repeated.normal), 1);
  });

  test("computes distance for each barycentric region of a single open triangle", () => {
    const read = createSignedMeshQuery(mesh([0, 0, 0, 2, 0, 0, 0, 2, 0], [0, 1, 2]), { boundary: "open" });
    for (const [point, squaredDistance] of [
      [[-1, -1, 1], 3], [[3, -1, 1], 3], [[-1, 3, 1], 3],
      [[1, -1, 1], 2], [[-1, 1, 1], 2], [[2, 2, 1], 3],
      [[0.5, 0.5, 1], 1], [[0.5, 0.5, 0], 0],
    ] satisfies [number[], number][])
      close(read(point).distance ** 2, squaredDistance);
  });

  test("assigns a concave crease an inward sign, a missing notch an outward sign and a reversed solid the opposite sign", () => {
    const read = createSignedMeshQuery(notchedPrism());
    const inside = read([0.9, 0.9, 0.5]);
    assert.equal(inside.feature, "edge");
    close(inside.signedDistance, -Math.sqrt(0.02));
    close(read([1.1, 1.1, 0.5]).signedDistance, 0.1);
    const reversed: Plain<number[]> = octahedron();
    const indices: number[] = reversed.indices;
    for (let i: number = 0; i < indices.length; i += 3) [indices[i], indices[i + 1]] = [indices[i + 1]!, indices[i]!];
    close(createSignedMeshQuery(reversed)([2, 0, 0]).signedDistance, -1);
  });

  test("searches separate component bounds and resolves equal-distance ties by original ordinal", () => {
    for (const swapOrder of [false, true]) {
      const m: IAutoMovieMesh = pairOfOctahedra(3, swapOrder);
      const read = createSignedMeshQuery(m);
      const fresh = (p: readonly number[]) => createSignedMeshQuery(m)(p);
      // Pre-seed from either side, throw on an invalid query between calls, and assert full witness parity.
      for (const seed of [[-2, 0, 0], [5, 0, 0]] as const) {
        read(seed);
        assert.throws(() => read([0, 0]));
        for (const [x, distance, witness] of [
          [-2, 1, -1], [5, 1, 4], [1.5, 0.5, swapOrder ? 2 : 1], [1.25, 0.25, 1], [1.75, 0.25, 2],
        ] as const) {
          const hit = read([x, 0, 0]);
          const ref = fresh([x, 0, 0]);
          close(hit.signedDistance, distance);
          close(hit.point[0]!, witness);
          assert.equal(hit.triangle, ref.triangle);
          assert.equal(hit.feature, ref.feature);
          assert.equal(hit.boundary, ref.boundary);
          assert.deepEqual(hit.point, ref.point);
          assert.deepEqual(hit.normal, ref.normal);
          assert.equal(hit.signedDistance, ref.signedDistance);
        }
      }
      close(read([0, 0, 0]).signedDistance, -1 / Math.sqrt(3));
      close(read([3, 0, 0]).signedDistance, -1 / Math.sqrt(3));
    }
  });

  test("preserves sub-nanometre dyadic signs above weld slack and rigid axis-permutation covariance", () => {
    const oct = octahedron();
    const read = createSignedMeshQuery(oct);
    // Face (0, 2, 4) lies on x + y + z = 1 with unit normal (1, 1, 1) / sqrt(3).
    // Offset by dyadic eps = 2^-34 (~5.8e-11, well below 1e-9 yet > weld slack ~1e-13).
    const eps: number = 2 ** -34;
    const base: number = 1 / 3;
    const outHit = read([base + eps, base + eps, base + eps]);
    const inHit = read([base - eps, base - eps, base - eps]);
    assert.ok(outHit.signedDistance > 0, `expected positive signed distance, got ${outHit.signedDistance}`);
    assert.ok(inHit.signedDistance < 0, `expected negative signed distance, got ${inHit.signedDistance}`);
    assert.ok(Math.abs(Math.abs(outHit.signedDistance) - outHit.distance) <= 1e-15);
    assert.ok(Math.abs(Math.abs(inHit.signedDistance) - inHit.distance) <= 1e-15);

    // Rigid axis permutation (x, y, z) -> (y, z, x) + translation (3, -2, 5) preserves unique witness.
    const shift: readonly [number, number, number] = [3, -2, 5];
    const permPos: number[] = [];
    for (let i: number = 0; i < oct.positions.length; i += 3) {
      permPos.push(
        oct.positions[i + 1]! + shift[0],
        oct.positions[i + 2]! + shift[1],
        oct.positions[i]! + shift[2],
      );
    }
    const permRead = createSignedMeshQuery(mesh(permPos, oct.indices));
    const q: readonly [number, number, number] = [0.6, 0.7, 0.5];
    const qPerm: readonly [number, number, number] = [q[1] + shift[0], q[2] + shift[1], q[0] + shift[2]];
    const h0 = read(q);
    const h1 = permRead(qPerm);
    assert.equal(h1.triangle, h0.triangle);
    assert.equal(h1.feature, h0.feature);
    close(h1.signedDistance, h0.signedDistance);
    close(h1.point[0]!, h0.point[1]! + shift[0]);
    close(h1.point[1]!, h0.point[2]! + shift[1]);
    close(h1.point[2]!, h0.point[0]! + shift[2]);
  });

  test("keeps the independently nearest triangle while pruning successive spatial queries", () => {
    const cells: number[][] = [];
    for (let x: number = 0; x < 4; ++x)
      for (let y: number = 0; y < 4; ++y)
        for (let z: number = 0; z < 2; ++z) cells.push([x, y, z]);
    const union: IAutoMovieMesh = createSignedVoxelUnion(cells);
    const read = createSignedMeshQuery(union);
    const corners: number[][] = Array.from(union.indices!, (vertex: number): number[] =>
      Array.from(union.positions.slice(3 * vertex, 3 * vertex + 3)));
    for (const point of [
      [-1, 1.3, 2.6], [0.2, 1.35, 2.1], [0.4, 1.4, 1.9],
      [1.1, 1.5, 1], [2, 2, 1], [3.8, 1.65, 0.2],
      [4.2, 1.7, 0.05], [3.7, 4.1, -0.2], [-1, 1.3, 2.6],
    ]) {
      const hit = read(point);
      let bestSquared: number = Infinity;
      let witnessSquared: number = Infinity;
      for (let i: number = 0; i < corners.length; i += 3) {
        const candidate: number = closestTriangleDistanceSquaredOracle(point, corners[i]!, corners[i + 1]!, corners[i + 2]!);
        bestSquared = Math.min(bestSquared, candidate);
        if (i / 3 === hit.triangle) witnessSquared = candidate;
      }
      close(hit.distance, Math.sqrt(bestSquared));
      close(Math.sqrt(witnessSquared), Math.sqrt(bestSquared));
    }
  });
});

describe("createSignedMeshQuery admission", () => {
  test("allows an open cap and reports its boundary while closed admission refuses it", () => {
    const solid: IAutoMovieMesh = octahedron();
    const cap: IAutoMovieMesh = { ...solid, indices: solid.indices!.slice(0, 12) };
    const read = createSignedMeshQuery(cap, { boundary: "open" });
    assert.ok(read([0, 0.5, 0]).signedDistance < 0);
    const above = read([0, 2, 0]);
    close(above.signedDistance, 1);
    assert.equal(above.feature, "vertex");
    assert.equal(above.boundary, false);
    const rim = read([0.55, 0.05, 0.55]);
    assert.equal(rim.feature, "edge");
    assert.equal(rim.boundary, true);
    close(rim.signedDistance, 0.15 / Math.sqrt(3));
    rim.normal.forEach((component: number) => close(component, 1 / Math.sqrt(3)));
    assert.throws(() => createSignedMeshQuery(cap), /paired oppositely wound/);
    const reversed: number[] = [...cap.indices!];
    [reversed[0], reversed[1]] = [reversed[1]!, reversed[0]!];
    assert.throws(() => createSignedMeshQuery({ ...cap, indices: reversed }, { boundary: "open" }), /singly or oppositely paired/);
    const closed = createSignedMeshQuery(solid);
    const open = createSignedMeshQuery(solid, { boundary: "open" });
    const boundaryPoint: number[] = [1.2, -0.1, 0];
    assert.deepEqual(open(boundaryPoint), closed(boundaryPoint));
    assert.equal(open(boundaryPoint).boundary, false);
  });

  test("welds unindexed corners and ignores unused positions but rejects disconnected fans", () => {
    const solid: Plain<number[]> = octahedron();
    const unindexed: number[] = solid.indices.flatMap((index: number) => solid.positions.slice(3 * index, 3 * index + 3));
    close(createSignedMeshQuery(mesh(unindexed, null))([2, 0, 0]).signedDistance, 1);
    close(createSignedMeshQuery({ ...solid, positions: [...solid.positions, 20, 20, 20] })([2, 0, 0]).signedDistance, 1);
    assert.throws(() => createSignedMeshQuery(pairOfOctahedra(2, false)), /disconnected surface fans/);
    const faces: number[] = solid.indices;
    for (const indices of [faces.slice(3), [faces[1]!, faces[0]!, ...faces.slice(2)], [...faces, ...faces.slice(0, 3)]])
      assert.throws(() => createSignedMeshQuery({ ...solid, indices }), /paired oppositely wound/);
  });

  test("refuses malformed topology, coordinates and query extents", () => {
    const source: Plain<number[]> = octahedron();
    for (const bad of [
      mesh([], []),
      { ...source, positions: [0] },
      { ...source, indices: [0, 1] },
      { ...source, indices: [0, 1, 99] },
      { ...source, indices: [0, 0, 0] },
      mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2, 0, 2, 1]),
      mesh([0, 0, 0, 1, 0, 0, 1, 1e-12, 0], [0, 1, 2]),
      { ...source, positions: source.positions.map((value: number) => value * 1e100) },
      { ...source, positions: source.positions.map((value: number) => value * 1e200) },
    ])
      assert.throws(() => createSignedMeshQuery(bad), /Signed/);
    const read = createSignedMeshQuery(source);
    const closed = createSignedMeshQuery(source, { boundary: "closed" });
    assert.deepEqual(read([0, 0, 0]), closed([0, 0, 0]));
    for (const point of [[], [0, 0], [0, 0, 0, 0], [1e308, 0, 0]])
      assert.throws(() => read(point), /Signed mesh/);
  });

  test("prepares and queries a dense 40k-triangle closed torus accurately", () => {
    const nu: number = 140;
    const nv: number = 140;
    const major: number = 1;
    const minor: number = 0.35;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i: number = 0; i < nu; ++i) {
      const u: number = (2 * Math.PI * i) / nu;
      const cu: number = Math.cos(u);
      const su: number = Math.sin(u);
      for (let j: number = 0; j < nv; ++j) {
        const v: number = (2 * Math.PI * j) / nv;
        const rad: number = major + minor * Math.cos(v);
        positions.push(rad * cu, minor * Math.sin(v), rad * su);
      }
    }
    for (let i: number = 0; i < nu; ++i) {
      const ni: number = (i + 1) % nu;
      for (let j: number = 0; j < nv; ++j) {
        const nj: number = (j + 1) % nv;
        const a: number = i * nv + j;
        const b: number = ni * nv + j;
        const c: number = ni * nv + nj;
        const d: number = i * nv + nj;
        indices.push(a, c, b, a, d, c);
      }
    }
    const read = createSignedMeshQuery(mesh(positions, indices));
    // A chord over the angle 2 pi / n misses its circle of radius r by r (1 - cos(pi / n)).
    const facets: number = (major + minor) * (1 - Math.cos(Math.PI / nu)) + minor * (1 - Math.cos(Math.PI / nv));
    for (let k: number = 0; k < 500; ++k) {
      const a: number = k * 0.61803398875 * 2 * Math.PI;
      const x: number = Math.cos(a) * (k % 2 === 0 ? 1.45 : 1.05);
      const y: number = Math.sin(a * 3) * 0.3;
      const z: number = Math.sin(a) * (k % 2 === 0 ? 1.45 : 1.05);
      const hit = read([x, y, z]);
      const analytic: number = Math.hypot(Math.hypot(x, z) - major, y) - minor;
      assert.ok(Math.abs(hit.signedDistance - analytic) <= facets, `${hit.signedDistance} instead of ${analytic}`);
    }
  });

  test("avoids redundant triUnitN/triBox buffers and redundant per-corner cross-product/normal sqrts", () => {
    const cells: number[][] = [];
    for (let x: number = 0; x < 3; ++x)
      for (let y: number = 0; y < 3; ++y)
        for (let z: number = 0; z < 2; ++z) cells.push([x, y, z]);
    const union: IAutoMovieMesh = createSignedVoxelUnion(cells);
    const triCount: number = union.indices!.length / 3;
    const origSqrt = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = ((x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    }) as typeof Math.sqrt;
    let elements: number = 0;
    let read!: ReturnType<typeof createSignedMeshQuery>;
    try {
      elements = countArrayElements(() => {
        read = createSignedMeshQuery(union);
      });
    } finally {
      Math.sqrt = origSqrt;
    }
    // 4 sqrts/tri (nLen + 3 edges) + edge/vertex normalizations; unrepaired code does 8 sqrts/tri (+3 corner cross-products + 1 redundant uLen).
    const maxSqrts: number = 6 * triCount + 64;
    assert.ok(
      sqrtCalls <= maxSqrts,
      `expected <= ${maxSqrts} Math.sqrt calls for ${triCount} triangles, got ${sqrtCalls}`,
    );
    // Without duplicate triUnitN (3F) and triBox (6F), total typed-array elements drop by 9*triCount (11072 -> <= 10400).
    assert.ok(
      elements <= 10400,
      `expected <= 10400 allocated elements for ${triCount} triangles, got ${elements}`,
    );
    // Witness accuracy check on face, edge, and vertex hits.
    close(read([-0.5, 1.5, 1.0]).signedDistance, 0.5);
    close(read([1.5, 1.5, 1.0]).signedDistance, -1.0);
    close(read([-1, -1, -1]).signedDistance, Math.sqrt(3));
  });
});

function octahedron(x: number = 0): Plain<number[]> {
  return mesh(
    [x + 1, 0, 0, x - 1, 0, 0, x, 1, 0, x, -1, 0, x, 0, 1, x, 0, -1],
    [2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0],
  );
}

function pairOfOctahedra(separation: number, rightFirst: boolean): IAutoMovieMesh {
  const left: Plain<number[]> = octahedron();
  const right: Plain<number[]> = octahedron(separation);
  const faces: number[] = right.indices.map((index: number) => index + 6);
  return mesh([...left.positions, ...right.positions], rightFirst ? [...faces, ...left.indices] : [...left.indices, ...faces]);
}

function notchedPrism(): IAutoMovieMesh {
  // CCW base of an L with a concave corner at (1, 1).
  const outline: number[][] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
  const triangles = [[0, 1, 3], [1, 2, 3], [0, 3, 5], [3, 4, 5]] as const;
  const positions: number[] = [0, 1].flatMap((z: number) => outline.flatMap(([x, y]) => [x!, y!, z]));
  const faces: number[] = triangles.flatMap(([a, b, c]) => [a, c, b, a + 6, b + 6, c + 6]);
  for (let i: number = 0; i < outline.length; i++) {
    const next: number = (i + 1) % outline.length;
    faces.push(i, next, next + 6, i, next + 6, i + 6);
  }
  return mesh(positions, faces);
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `Expected ${actual} within 1e-9 of ${expected}.`);
}
