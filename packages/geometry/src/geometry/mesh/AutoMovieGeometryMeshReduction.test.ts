import assert from "node:assert/strict";
import { test } from "vitest";

import { adjacentFloat64 } from "../../internal/binary64/binary64Operations/adjacentFloat64";
import { QUADRIC } from "../../internal/mesh-reduction/QUADRIC";
import { fillQuadrics } from "../../internal/mesh-reduction/fillQuadrics";
import { readQuadric } from "../../internal/mesh-reduction/readQuadric";
import { countLeastUnits } from "../../internal/test/engine/countLeastUnits";
import { sampleSimplex } from "../../internal/test/engine/sampleSimplex";
import { closestPointOnTriangle } from "../../internal/triangle-geometry/closestPointOnTriangle";
import { AutoMovieGeometryMeshReduction } from "./AutoMovieGeometryMeshReduction";

test.each([8, 16])("reduce ranks only local collapses across %i disjoint panels", (count) => {
  // The unused origin is read once by fillQuadrics and once per candidate by readQuadric.
  let origins = 0;
  const positions = [0, 0, 0];
  Object.defineProperty(positions, 0, { get() { ++origins; return 0; } });
  const faces: number[] = [];
  const boundary: number[] = [];
  for (let i = 0; i < count; ++i) {
    const x = 4 * i + 2;
    const v = positions.length / 3;
    positions.push(x, 0, 0, x - 1, 0, -1, x + 1, 0, -1, x + 1, 0, 1, x - 1, 0, 1);
    for (let j = 0; j < 4; ++j) {
      boundary.push(v + j + 1);
      faces.push(v, v + j + 1, v + (j + 1) % 4 + 1);
    }
  }
  const result = AutoMovieGeometryMeshReduction.reduce(positions, faces, 0.001);
  assert.deepEqual(result.vertices, boundary);
  assert.equal(result.indices.length, 6 * count);
  assert.ok(origins <= 1 + 4 * count, `${origins} origin reads`);
  // A full rescan after each independent centre removal sees the same four open
  // neighbours of each remaining centre. Only the ridge penalty remains,
  // with squared displacement 2 and weight 1e-7 relative to the face planes.
  origins = 0;
  const quadrics = fillQuadrics(positions, faces, positions.length / 3);
  for (let removed = 0; removed < count; ++removed)
    for (let i = removed; i < count; ++i) {
      const v = 5 * i + 1;
      for (let j = 1; j <= 4; ++j)
        assert.ok(Math.abs(readQuadric(quadrics, v, positions, v + j) - 2 / 10000001) <= Number.EPSILON);
    }
  assert.equal(origins, 1 + 2 * count * (count + 1));
  assert.ok(origins > 1 + 4 * count);
});

test.each([4, 8])("reduceCertified skips surface work below the reuse threshold for %i rows", (rows) => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rows; ++i) {
    for (let j = 0; j < 3; ++j) positions.push(j, 0, i);
    if (i === 0) continue;
    for (let j = 0; j < 2; ++j) {
      const v = 3 * (i - 1) + j;
      indices.push(v, v + 3, v + 1, v + 1, v + 3, v + 4);
    }
  }
  const error = 0.001;
  let reads = 0;
  function counted(values: number[]): number[] {
    return new Proxy(values, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
  }
  function trial(expectedUses: number) {
    // Count reads on the owned snapshot. Both paths read the caller's buffer only once.
    const from = Array.from;
    reads = 0;
    Array.from = new Proxy(from, {
      apply(target, receiver, args) {
        const copy = Reflect.apply(target, receiver, args);
        return args[0] === positions ? counted(copy as number[]) : copy;
      },
    });
    try {
      const result = AutoMovieGeometryMeshReduction.reduceCertified({ positions, indices, error, expectedUses });
      return { ...result, reads };
    } finally {
      Array.from = from;
    }
  }
  const skipped = trial(1);
  const used = trial(2);
  assert.equal(skipped.reduced, null);
  assert.equal(skipped.certificate.reason, "unprofitable");
  assert.equal(skipped.certificate.digest, used.certificate.digest);
  assert.deepEqual(skipped.certificate.bounds, used.certificate.bounds);
  assert.ok(used.reduced && used.certificate.certified);
  assert.ok(used.reduced.indices.length < indices.length);
  reads = 0;
  const direct = AutoMovieGeometryMeshReduction.reduce(counted(positions), indices, error);
  const reduction = reads;
  assert.deepEqual(used.reduced, direct);
  reads = 0;
  const certificate = AutoMovieGeometryMeshReduction.certify(counted(positions), indices, direct, error);
  const certification = reads;
  assert.deepEqual(used.certificate, certificate);
  // Digest and the two bounds passes suffice for an unprofitable request.
  assert.ok(skipped.reads <= 3 * positions.length);
  assert.ok(reduction > 0 && certification > 3 * positions.length);
  assert.ok(used.reads > skipped.reads);
  assert.equal(used.reads, reduction + certification);
});

test("Certify geometry and projected error separately before mesh reduction", () => {
  for (const side of [4, 8]) {
    const { positions, indices } = sheet(side);
    const groups = indices.filter((_, i: number) => i % 3 === 0).map((v: number) => +(positions[3 * v]! >= side / 2));
    let reads: number = 0;
    function counted(values: number[]): number[] {
      const copy = values.slice();
      values.forEach((_, i: number) => Object.defineProperty(copy, i, {
        get(): number { ++reads; return values[i]!; },
      }));
      return copy;
    }
    const request = {
      positions: counted(positions), indices: counted(indices), error: 0.001,
      faceGroups: groups, lockedVertices: [side + 2], expectedUses: 1,
    };
    const original = positions[0]!;
    let before: string | undefined;
    for (const x of [original, original + 0.25, original]) {
      positions[0] = x;
      const reference = AutoMovieGeometryMeshReduction.certify(
        positions, indices, { vertices: [], indices: [] }, request.error, request,
      );
      reads = 0;
      const { reduced, certificate } = AutoMovieGeometryMeshReduction.reduceCertified(request);
      assert.equal(reduced, null);
      assert.deepEqual(certificate, {
        ...reference, reason: "unprofitable", forwardError: 0, reverseError: 0,
        twoSidedError: 0, maxNormalAngleDegrees: 0, reducedTriangleCount: indices.length / 3,
      });
      before ??= certificate.digest;
      assert.equal(certificate.digest === before, x === original);
      assert.equal(reads, positions.length + indices.length);
    }
  }
});

/** A closed ball of rings and spokes with a pole at each end. */
function ball(radius: number, rings: number, spokes: number): { positions: number[]; indices: number[] } {
  const positions: number[] = [0, radius, 0];
  for (let i: number = 1; i < rings; ++i)
    for (let k: number = 0; k < spokes; ++k) {
      const down: number = i / rings * Math.PI;
      const round: number = k / spokes * 2 * Math.PI;
      positions.push(radius * Math.sin(down) * Math.cos(round), radius * Math.cos(down), radius * Math.sin(down) * Math.sin(round));
    }
  positions.push(0, -radius, 0);
  const last: number = positions.length / 3 - 1;
  const at = (ring: number, spoke: number): number => 1 + ring * spokes + spoke % spokes;
  const indices: number[] = [];
  for (let k: number = 0; k < spokes; ++k) {
    indices.push(0, at(0, k + 1), at(0, k));
    for (let i: number = 0; i < rings - 2; ++i)
      indices.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
    indices.push(last, at(rings - 2, k), at(rings - 2, k + 1));
  }
  return { positions, indices };
}

/** A flat sheet of unit squares, open all round. */
function sheet(side: number): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  for (let i: number = 0; i <= side; ++i) for (let k: number = 0; k <= side; ++k) positions.push(i, 0, k);
  const indices: number[] = [];
  for (let i: number = 0; i < side; ++i)
    for (let k: number = 0; k < side; ++k) {
      const a: number = i * (side + 1) + k;
      indices.push(a, a + 1, a + side + 1, a + 1, a + side + 2, a + side + 1);
    }
  return { positions, indices };
}

/** Six times the enclosed volume. */
function volume(positions: readonly number[], faces: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3).map((v) => positions.slice(3 * v, 3 * v + 3)) as [number[], number[], number[]];
    sum += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) + a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return Math.abs(sum);
}

/** The largest distance from a vertex of the source to the reduced surface. */
function farthest(positions: readonly number[], vertices: ArrayLike<number>, faces: ArrayLike<number>): number {
  const weights: Float64Array = new Float64Array(3);
  const at = (v: number): [number, number, number] => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
  let most: number = 0;
  for (let v: number = 0; v < positions.length / 3; ++v) {
    let least: number = Infinity;
    // A vertex no farther than the farthest one so far changes nothing.
    for (let i: number = 0; i < faces.length && least > most; i += 3)
      least = Math.min(least, closestPointOnTriangle(...at(v), ...at(vertices[faces[i]!]!), ...at(vertices[faces[i + 1]!]!), ...at(vertices[faces[i + 2]!]!), weights));
    most = Math.max(most, least);
  }
  return Math.sqrt(most);
}

/**
 * How many vertices a plain grid of rings and spokes needs for the same error.
 *
 * It uses the rings of the source. Half of the error goes to the profile and
 * half to the circle, whose chord of `2 a` radians sinks by `r (1 - cos a)`.
 * For a ball the count goes by 1 / error. A reduction that searches needs no
 * more than this.
 *
 * @param profile Radius and height of each ring, from pole to pole.
 */
function gridCount(profile: readonly (readonly [radius: number, height: number])[], error: number): number {
  const half: number = error / 2;
  const holds = (from: number, to: number): boolean => {
    const [[r, y], [s, z]] = [profile[from]!, profile[to]!];
    const length: number = Math.hypot(s - r, z - y);
    return profile.slice(from + 1, to).every(([t, w]) => Math.abs((s - r) * (w - y) - (z - y) * (t - r)) <= half * length);
  };
  let count: number = 2;
  for (let from: number = 0; ;) {
    let to: number = from + 1;
    while (to + 1 < profile.length && holds(from, to + 1)) ++to;
    if (to === profile.length - 1) return count;
    const [radius] = profile[to]!;
    count += radius <= half ? 3 : Math.max(3, Math.ceil(Math.PI / Math.acos(1 - half / radius)));
    from = to;
  }
}

/** The profile of `ball`. */
function profileOf(radius: number, rings: number): [number, number][] {
  return Array.from({ length: rings + 1 }, (_, i) => [radius * Math.sin(i / rings * Math.PI), radius * Math.cos(i / rings * Math.PI)]);
}

test("a ball keeps some of its own vertices, stays closed and stays within each error, with no more vertices than a grid", () => {
  const radius: number = 100;
  const { positions, indices } = ball(radius, 40, 80);
  const whole: number = volume(positions, indices);
  // The source's own faces sink under the ball by this at most: R d^2 / 8 along
  // each of the two sides d of a square of its grid.
  const source: number = radius * (Math.PI / 40) ** 2 / 4;
  let before: number = Infinity;
  for (const error of [0.1, 0.5, 1, 2]) {
    const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, error);
    assert.ok(vertices.every((vertex, i) => i === 0 || vertex > vertices[i - 1]!));
    const runs: Set<string> = new Set();
    for (let i: number = 0; i < faces.length; ++i) runs.add(faces[i]! + ">" + faces[i % 3 === 2 ? i - 2 : i + 1]!);
    assert.equal(runs.size, faces.length);
    for (const run of runs) assert.ok(runs.has(run.split(">").reverse().join(">")), run);
    // From the source to the reduced surface, and back.
    const off: number = farthest(positions, vertices, faces);
    assert.ok(off <= error, `${off} for ${error}`);
    const inner: number = radius - error - source;
    for (let i: number = 0; i < faces.length; i += 3) {
      const corners = [0, 1, 2].map((k): [number, number, number] => {
        const v: number = 3 * vertices[faces[i + k]!]!;
        return [positions[v]!, positions[v + 1]!, positions[v + 2]!];
      });
      for (const point of sampleSimplex(corners)) assert.ok(Math.hypot(...point) >= inner, `${Math.hypot(...point)} for ${error}`);
    }
    // A closed surface that lies outside the ball of that radius encloses it.
    const left: number = volume(positions, faces.map((v) => vertices[v]!));
    assert.ok(left < whole && left >= 8 * Math.PI * inner ** 3, `${left / whole} for ${error}`);
    assert.ok(vertices.length <= gridCount(profileOf(radius, 40), error), `${vertices.length} for ${error}`);
    assert.ok(vertices.length < before, `${vertices.length} for ${error}`);
    before = vertices.length;
  }
});

test("no source vertex lies farther from the reduced surface than the error", () => {
  const { positions, indices } = ball(100, 40, 80);
  // Dents of one vertex, which the mean of the planes around them hides.
  let dents: number = 0;
  for (let v: number = 7; v < positions.length / 3; v += 53, ++dents) for (let k: number = 0; k < 3; ++k) positions[3 * v + k]! *= 1.02;
  const error: number = 1;
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, error);
  // A grid for the ball, and for each dent its vertex and the six about it.
  assert.ok(vertices.length <= gridCount(profileOf(100, 40), error) + 7 * dents, String(vertices.length));
  const off: number = farthest(positions, vertices, faces);
  assert.ok(off <= error, String(off));
});

test("a flat sheet loses everything inside and keeps its whole open edge", () => {
  const side: number = 8;
  const { positions, indices } = sheet(side);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1e-3);
  const edge = (v: number): boolean => [0, side].includes(positions[3 * v]!) || [0, side].includes(positions[3 * v + 2]!);
  for (let v: number = 0; v < positions.length / 3; ++v) if (edge(v)) assert.ok(vertices.includes(v), String(v));
  // The edge alone spans a flat sheet.
  assert.equal(vertices.length, 4 * side);
  let area: number = 0;
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3).map((v) => 3 * vertices[v]!) as [number, number, number];
    area += (positions[b + 2]! - positions[a + 2]!) * (positions[c]! - positions[a]!) -
      (positions[b]! - positions[a]!) * (positions[c + 2]! - positions[a + 2]!);
  }
  assert.ok(Math.abs(area / 2 - side * side) < 1e-9, String(area / 2));
});

test("two balls joined by a rod thinner than the error stay closed with two faces on each edge", () => {
  const { positions, indices } = ball(100, 60, 60);
  // Squeeze the middle into a rod.
  const squeeze = (height: number): number => Math.min(1, Math.abs(height) / 60) ** 6 + 0.002;
  for (let v: number = 0; v < positions.length; v += 3) {
    const near: number = squeeze(positions[v + 1]!);
    positions[v]! *= near;
    positions[v + 2]! *= near;
  }
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1);
  const profile = profileOf(100, 60).map(([radius, height]) => [radius * squeeze(height), height] as const);
  assert.ok(vertices.length <= gridCount(profile, 1), String(vertices.length));
  const runs: Map<string, number> = new Map();
  for (let i: number = 0; i < faces.length; ++i) {
    const run: string = faces[i]! + ">" + faces[i % 3 === 2 ? i - 2 : i + 1]!;
    runs.set(run, (runs.get(run) ?? 0) + 1);
  }
  for (const [run, count] of runs) {
    assert.equal(count, 1, run);
    assert.ok(runs.has(run.split(">").reverse().join(">")), run);
  }
});

test("a closed part smaller than the error keeps four faces that enclose a volume", () => {
  const { positions, indices } = ball(0.1, 6, 8);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1);
  assert.equal(vertices.length, 4);
  assert.equal(faces.length, 12);
  assert.ok(volume(positions, faces.map((v) => vertices[v]!)) > 0);
  assert.deepEqual(AutoMovieGeometryMeshReduction.reduce([], [], 0.1), {
    vertices: [],
    indices: [],
  });
});

test("hole-fill reduction removes the center vertex across d = 3, 6 and 12 and allocates share scratch only on demand", () => {
  const buildHoleFillFan = (degree: number): { positions: number[]; indices: number[] } => {
    const positions: number[] = [0, 0, 0];
    if (degree === 3) {
      for (let i: number = 0; i < 3; ++i) {
        const a: number = (i * 2 * Math.PI) / 3;
        positions.push(Math.cos(a), 0, Math.sin(a));
      }
    } else {
      // Pinwheel star polygon: star-shaped from origin 0, while every boundary vertex lies
      // outside the kernel so all half-edge collapses fail faceTurns and fillHole removes 0.
      const blades: number = degree / 2;
      const step: number = (2 * Math.PI) / blades;
      const offset: number = step * 0.875;
      for (let b: number = 0; b < blades; ++b) {
        const base: number = b * step;
        positions.push(Math.cos(base), 0, Math.sin(base));
        positions.push(0.2 * Math.cos(base + offset), 0, 0.2 * Math.sin(base + offset));
      }
    }
    const indices: number[] = [];
    for (let i: number = 0; i < degree; ++i)
      indices.push(0, 1 + i, 1 + ((i + 1) % degree));
    return { positions, indices };
  };

  const countShareBufAllocs = (run: () => void): number => {
    const OrigF64 = globalThis.Float64Array;
    let shareAllocs: number = 0;
    globalThis.Float64Array = new Proxy(OrigF64, {
      construct(target, args) {
        if (args.length === 1 && args[0] === QUADRIC) ++shareAllocs;
        return Reflect.construct(target, args);
      },
    });
    try {
      run();
    } finally {
      globalThis.Float64Array = OrigF64;
    }
    return shareAllocs;
  };

  // Positive control: a collapse-only mesh performs zero hole fills and allocates zero share buffers.
  const collapseOnly = ball(0.1, 6, 8);
  const collapseShareAllocs: number = countShareBufAllocs(() => {
    const reduced = AutoMovieGeometryMeshReduction.reduce(collapseOnly.positions, collapseOnly.indices, 1);
    assert.equal(reduced.vertices.length, 4);
    assert.equal(reduced.indices.length, 12);
  });
  assert.equal(
    collapseShareAllocs,
    0,
    `expected 0 Float64Array(${QUADRIC}) allocations on collapse-only mesh, got ${collapseShareAllocs}`,
  );

  for (const degree of [3, 6, 12] as const) {
    const { positions, indices } = buildHoleFillFan(degree);
    let reduced: AutoMovieGeometryMeshReduction.IReduced | undefined;
    const holeShareAllocs: number = countShareBufAllocs(() => {
      reduced = AutoMovieGeometryMeshReduction.reduce(positions, indices, 0.5);
    });
    assert.ok(reduced !== undefined);
    // Center vertex 0 is removed via fillHole, leaving degree - 2 triangles spanning boundary vertices 1..degree.
    assert.equal(reduced.vertices.length, degree, `d=${degree}: unexpected kept vertex count`);
    assert.ok(!reduced.vertices.includes(0), `d=${degree}: center vertex 0 should be removed`);
    assert.equal(reduced.indices.length, (degree - 2) * 3, `d=${degree}: unexpected triangle count`);
    // Lazily allocates at most one reusable Float64Array(11) scratch buffer per reduction.
    assert.ok(
      holeShareAllocs <= 1,
      `d=${degree}: expected <= 1 shareBuf allocation, got ${holeShareAllocs}`,
    );
  }
});

test("certifies geometric and projected mesh reduction separately with locked seams, flat zero-refinement, and unprofitable bypass (#8133)", () => {
  // N and 2N planar sheets split across two material groups by a central crease seam.
  for (const side of [4, 8] as const) {
    const { positions, indices } = sheet(side);
    const half: number = side / 2;
    const faceCount: number = indices.length / 3;
    const faceGroups: number[] = new Array<number>(faceCount);
    for (let f: number = 0; f < faceCount; ++f) {
      const a: number = indices[3 * f]!;
      const b: number = indices[3 * f + 1]!;
      const c: number = indices[3 * f + 2]!;
      const meanX: number = (positions[3 * a]! + positions[3 * b]! + positions[3 * c]!) / 3;
      faceGroups[f] = meanX < half ? 0 : 1;
    }

    // Unprofitable single-use control skips reduction cleanly with zero collapse work.
    const unprofitable = AutoMovieGeometryMeshReduction.reduceCertified({
      positions,
      indices,
      error: 1e-3,
      faceGroups,
      expectedUses: 1,
      minUses: 2,
    });
    assert.equal(unprofitable.reduced, null);
    assert.equal(unprofitable.certificate.certified, false);
    assert.equal(unprofitable.certificate.reason, "unprofitable");
    assert.equal(unprofitable.certificate.reducedTriangleCount, faceCount);
    assert.equal(unprofitable.certificate.subdivisions, 0);

    // Profitable multi-use source reduces flat interiors while locking borders and material seam.
    const result = AutoMovieGeometryMeshReduction.reduceCertified({
      positions,
      indices,
      error: 1e-3,
      faceGroups,
      expectedUses: 4,
      minUses: 2,
    });
    assert.ok(result.reduced !== null);
    assert.equal(result.certificate.certified, true);
    assert.equal(result.certificate.reason, "certified");
    assert.ok(result.certificate.twoSidedError <= 1e-12);
    assert.equal(result.certificate.maxNormalAngleDegrees, 0);
    // Flat planar interiors require zero certificate subdivisions even across N and 2N.
    assert.equal(result.certificate.subdivisions, 0);
    assert.ok(result.reduced.indices.length < indices.length);
    const keptSet: ReadonlySet<number> = new Set(result.reduced.vertices);
    for (let v: number = 0; v < positions.length / 3; ++v) {
      const x: number = positions[3 * v]!;
      const z: number = positions[3 * v + 2]!;
      const isBorderOrSeam: boolean = x === 0 || x === side || z === 0 || z === side || x === half;
      if (isBorderOrSeam) assert.ok(keptSet.has(v), `side=${side}: lost locked seam/border vertex ${v}`);
    }
    assert.equal(result.certificate.bounds.min.x, 0);
    assert.equal(result.certificate.bounds.max.x, side);
    assert.equal(result.certificate.bounds.min.z, 0);
    assert.equal(result.certificate.bounds.max.z, side);
  }

  // Curved ball with an explicit locked contact vertex certifies two-sided geometric error separately from camera views.
  const sphere = ball(10, 12, 24);
  const contactVertex: number = 1 + 5 * 24 + 3;
  const curved = AutoMovieGeometryMeshReduction.reduceCertified({
    positions: sphere.positions,
    indices: sphere.indices,
    error: 0.25,
    lockedVertices: [contactVertex],
    expectedUses: 8,
  });
  assert.ok(curved.reduced !== null);
  assert.equal(curved.certificate.certified, true);
  assert.ok(curved.reduced.vertices.includes(contactVertex));
  assert.ok(curved.reduced.indices.length < sphere.indices.length);
  assert.ok(curved.certificate.twoSidedError > 0);
  assert.ok(curved.certificate.twoSidedError <= 0.25);
  assert.ok(curved.certificate.forwardError <= curved.certificate.twoSidedError);
  assert.ok(curved.certificate.reverseError <= curved.certificate.twoSidedError);
  assert.ok(farthest(sphere.positions, curved.reduced.vertices, curved.reduced.indices) <= curved.certificate.twoSidedError);

  // Over-reduced mesh is rejected by independent geometric certification and projected check.
  const overReduced = AutoMovieGeometryMeshReduction.reduce(sphere.positions, sphere.indices, 1.0);
  const rejectedGeo = AutoMovieGeometryMeshReduction.certify(
    sphere.positions,
    sphere.indices,
    overReduced,
    0.25,
    { lockedVertices: [contactVertex] },
  );
  assert.equal(rejectedGeo.certified, false);
  const rejectedProj = AutoMovieGeometryMeshReduction.certifyProjectedError(rejectedGeo, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    maxPixelError: 100,
  });
  assert.equal(rejectedProj.certified, false);
  assert.equal(rejectedProj.reason, "geometry_uncertified");

  // Separate projected pixel error certification: near fails, far passes, telephoto at far fails, no-depth fails.
  const near = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "perspective",
    focalLengthX: 1000,
    focalLengthY: 1000,
    minDepth: 15,
    maxExtentX: 10,
    maxExtentY: 10,
    maxPixelError: 0.5,
  });
  assert.equal(near.certified, false);
  assert.equal(near.reason, "pixel_error_exceeded");
  assert.ok(near.pixelError > 0.5);

  const far = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "perspective",
    focalLengthX: 1000,
    focalLengthY: 1000,
    minDepth: 1000,
    maxExtentX: 10,
    maxExtentY: 10,
    maxPixelError: 0.5,
  });
  assert.equal(far.certified, true);
  assert.equal(far.reason, "certified");
  const expectedAxisBound: number =
    1000 * curved.certificate.twoSidedError * (1 / 1000 + 10 / (1000 * 1000));
  assert.ok(far.pixelErrorX >= expectedAxisBound);
  assert.ok(far.pixelError <= 0.5);

  // Telephoto lens at the same far distance still rejects reduction (never drop by distance alone).
  const telephoto = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "perspective",
    focalLengthX: 25000,
    focalLengthY: 25000,
    minDepth: 1000,
    maxExtentX: 10,
    maxExtentY: 10,
    maxPixelError: 0.5,
  });
  assert.equal(telephoto.certified, false);
  assert.equal(telephoto.reason, "pixel_error_exceeded");

  // Near-plane crossing / missing positive depth bound always falls back to original geometry.
  const noDepth = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "perspective",
    focalLengthX: 1000,
    focalLengthY: 1000,
    minDepth: 0,
    maxExtentX: 10,
    maxExtentY: 10,
    maxPixelError: 10,
  });
  assert.equal(noDepth.certified, false);
  assert.equal(noDepth.reason, "no_depth_bound");

  // Orthographic projection, deformation/lens margins, shading limit, silhouette change, and exact passes.
  const orthoPass = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    maxPixelError: 0.5,
  });
  assert.equal(orthoPass.certified, true);

  const deformedFail = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    deformationMargin: 0.5,
    lensErrorPixels: 0.1,
    maxPixelError: 0.5,
  });
  assert.equal(deformedFail.certified, false);
  assert.equal(deformedFail.reason, "pixel_error_exceeded");

  const shadingFail = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    maxPixelError: 10,
    maxNormalAngleDegrees: 0.1,
  });
  assert.equal(shadingFail.certified, false);
  assert.equal(shadingFail.reason, "shading_limit");

  const silhouetteFail = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    maxPixelError: 10,
    silhouetteOwnershipChanged: true,
  });
  assert.equal(silhouetteFail.certified, false);
  assert.equal(silhouetteFail.reason, "silhouette_change");

  const exactPass = AutoMovieGeometryMeshReduction.certifyProjectedError(curved.certificate, {
    projection: "orthographic",
    focalLengthX: 1,
    focalLengthY: 1,
    maxPixelError: 10,
    requireExact: true,
  });
  assert.equal(exactPass.certified, false);
  assert.equal(exactPass.reason, "exact_required");

  // Invalidation digest changes on edit and restores identically on undo.
  const editedPositions: number[] = sphere.positions.slice();
  editedPositions[0]! += 0.01;
  const edited = AutoMovieGeometryMeshReduction.reduceCertified({
    positions: editedPositions,
    indices: sphere.indices,
    error: 0.25,
    lockedVertices: [contactVertex],
    expectedUses: 8,
  });
  assert.notEqual(edited.certificate.digest, curved.certificate.digest);
  editedPositions[0] = sphere.positions[0]!;
  const undone = AutoMovieGeometryMeshReduction.reduceCertified({
    positions: editedPositions,
    indices: sphere.indices,
    error: 0.25,
    lockedVertices: [contactVertex],
    expectedUses: 8,
  });
  assert.equal(undone.certificate.digest, curved.certificate.digest);

  // Adversarial coplanar overlap controls: overlapping/duplicate triangles must NEVER mask an interior hole.
  // Unit right triangle ABC with edge midpoints D, E, F: corner triangles ADF, DBE, FEC plus duplicate ADF
  // sum to 100% of Area(ABC) and cover all 3 corners, yet omit the central triangle DEF.
  const holePositions: readonly number[] = [
    0, 0, 0, // 0: A
    1, 0, 0, // 1: B
    0, 0, 1, // 2: C
    0.5, 0, 0, // 3: D (midpoint AB)
    0.5, 0, 0.5, // 4: E (midpoint BC)
    0, 0, 0.5, // 5: F (midpoint CA)
    0.45, 0, 0.05, // 6: interior point near D for distinct-overlap face
    0.05, 0, 0.45, // 7: interior point near F for distinct-overlap face
  ];
  const srcUnitTri: readonly number[] = [0, 2, 1];
  const duplicateOverlapWithHole: AutoMovieGeometryMeshReduction.IReduced = {
    vertices: [0, 1, 2, 3, 4, 5],
    indices: [
      0, 5, 3, // ADF
      3, 4, 1, // DBE
      5, 2, 4, // FEC
      0, 5, 3, // duplicate ADF
    ],
  };
  const dupHoleCert = AutoMovieGeometryMeshReduction.certify(
    holePositions,
    srcUnitTri,
    duplicateOverlapWithHole,
    1e-3,
  );
  assert.equal(dupHoleCert.certified, false);
  assert.equal(dupHoleCert.reason, "forward_uncertified");

  // Distinct overlapping triangles (no identical duplicates) exceeding 100% area while leaving a central hole.
  const distinctOverlapWithHole: AutoMovieGeometryMeshReduction.IReduced = {
    vertices: [0, 1, 2, 3, 4, 5, 6, 7],
    indices: [
      0, 5, 3, // ADF
      3, 4, 1, // DBE
      5, 2, 4, // FEC
      0, 7, 6, // distinct triangle inside ADF
      0, 5, 6, // distinct overlapping triangle inside ADF
      0, 7, 3, // distinct overlapping triangle inside ADF
    ],
  };
  const distinctHoleCert = AutoMovieGeometryMeshReduction.certify(
    holePositions,
    srcUnitTri,
    distinctOverlapWithHole,
    1e-3,
  );
  assert.equal(distinctHoleCert.certified, false);
  assert.equal(distinctHoleCert.reason, "forward_uncertified");

  // Adversarial near-coplanar flipped diagonal: A=(0,0,0), B=(1,0,0), C=(1,1,1e-7), D=(0,1,0).
  // Source ABC/ACD vs candidate ABD/BCD shares all 4 corners and has normal dot ~ 1-1e-14,
  // yet center separation is ~5e-8 > requested error 1e-10 and MUST be rejected.
  const bentSquarePositions: readonly number[] = [
    0, 0, 0, // 0: A
    1, 0, 0, // 1: B
    1, 1, 1e-7, // 2: C
    0, 1, 0, // 3: D
  ];
  const flippedQuadCert = AutoMovieGeometryMeshReduction.certify(
    bentSquarePositions,
    [0, 1, 2, 0, 2, 3],
    { vertices: [0, 1, 2, 3], indices: [0, 1, 3, 1, 2, 3] },
    1e-10,
  );
  assert.equal(flippedQuadCert.certified, false);

  // Adversarial thin missing strip along an outer border: height 1e-6 along AB exceeds 1e-10
  // even though its area/perimeter inradius would be tiny relative to the outer border.
  const borderStripPositions: readonly number[] = [
    0, 0, 0, // 0: A
    1, 0, 0, // 1: B
    0, 0, 1, // 2: C
    0, 0, 1e-6, // 3: A' shifted inward from outer edge AB
    1 - 1e-6, 0, 1e-6, // 4: B' shifted inward from outer edge AB
  ];
  const borderStripCert = AutoMovieGeometryMeshReduction.certify(
    borderStripPositions,
    [0, 2, 1],
    { vertices: [0, 1, 2, 3, 4], indices: [3, 2, 4] },
    1e-10,
  );
  assert.equal(borderStripCert.certified, false);

  // Far-translated 45-degree sloped planar sheet (absX === absZ >= absY tie + large offset 1e6)
  // must certify with distinct projection axes, zero subdivisions, and no cancellation drift.
  const flatBase = sheet(4);
  const offset: number = 1e6;
  const tiltedTranslatedPositions: number[] = [];
  for (let i: number = 0; i < flatBase.positions.length; i += 3) {
    const u: number = flatBase.positions[i]!;
    const v: number = flatBase.positions[i + 2]!;
    // Plane x + z = const -> normal (1, 0, 1)/sqrt(2), exact absX === absZ tie.
    tiltedTranslatedPositions.push(offset + u, offset + v, offset - u);
  }
  const tiltedCert = AutoMovieGeometryMeshReduction.reduceCertified({
    positions: tiltedTranslatedPositions,
    indices: flatBase.indices,
    error: 1e-6,
    expectedUses: 4,
  });
  assert.ok(tiltedCert.reduced !== null);
  assert.equal(tiltedCert.certificate.certified, true);
  assert.equal(tiltedCert.certificate.subdivisions, 0);
  assert.ok(tiltedCert.certificate.twoSidedError <= 1e-6);
});

test("prunes reduction witnesses in both directions despite opposing face order", () => {
  const work: number[] = [];
  for (const count of [128, 256]) {
    const faces = Array.from({ length: count }, (_, i) => [3 * i, 3 * i + 1, 3 * i + 2]);
    const vertices = faces.flat();
    const indices = faces.flatMap((_, i) => faces[i % 2 ? count - (i + 1) / 2 : i / 2]!);
    const reduced = { vertices, indices: vertices };
    let digest: string | undefined;
    for (const shift of [0, 0.25, 0]) {
      const raw = faces.flatMap((_, i) => [4 * i, 0, shift, 4 * i + 1, 0, shift, 4 * i, 1, shift]);
      let reads = 0;
      const positions = new Proxy(raw, {
        get(values, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, receiver);
        },
      });
      const result = AutoMovieGeometryMeshReduction.certify(positions, indices, reduced, 0);
      assert.equal(result.reason, "certified");
      assert.deepEqual([result.forwardError, result.reverseError, result.maxNormalAngleDegrees, result.subdivisions],
        [0, 0, 0, 0]);
      assert.deepEqual(result, AutoMovieGeometryMeshReduction.certify(raw, indices, reduced, 0));
      digest ??= result.digest;
      assert.equal(result.digest === digest, shift === 0);
      // Digest and bounds take three passes. Each direction reads each face for setup and
      // certification, three hints and at most one leaf on the first corner's hint miss.
      work.push(reads / raw.length);
    }
  }
  assert.ok(work.every((passes) => passes <= 3 + 2 * (2 + 3 + 4)), JSON.stringify(work));
});

test("certifyProjectedError refuses extreme focal lengths and NaN view inputs", () => {
  const sphere = ball(10, 8, 16);
  const { certificate } = AutoMovieGeometryMeshReduction.reduceCertified({
    positions: sphere.positions,
    indices: sphere.indices,
    error: 0.25,
    expectedUses: 4,
  });
  assert.equal(certificate.certified, true);

  // Extreme focal length overflows pixelError to Infinity and must reject.
  const hugeFocal = AutoMovieGeometryMeshReduction.certifyProjectedError(certificate, {
    projection: "orthographic",
    focalLengthX: 1e308,
    focalLengthY: 1e308,
    maxPixelError: 10,
  });
  assert.equal(hugeFocal.certified, false);
  assert.equal(hugeFocal.reason, "pixel_error_exceeded");

  // Non-finite focal lengths, pixel budgets, extents, and margins must refuse as invalid_view.
  for (const badView of [
    { projection: "orthographic", focalLengthX: NaN, focalLengthY: 1, maxPixelError: 1 },
    { projection: "orthographic", focalLengthX: Infinity, focalLengthY: 1, maxPixelError: 1 },
    { projection: "orthographic", focalLengthX: 1, focalLengthY: 1, maxPixelError: NaN },
    { projection: "orthographic", focalLengthX: 1, focalLengthY: 1, maxPixelError: 1, deformationMargin: NaN },
    { projection: "orthographic", focalLengthX: 1, focalLengthY: 1, maxPixelError: 1, lensErrorPixels: NaN },
    { projection: "orthographic", focalLengthX: 1, focalLengthY: 1, maxPixelError: 1, maxNormalAngleDegrees: NaN },
    { projection: "perspective", focalLengthX: 1000, focalLengthY: 1000, minDepth: 10, maxExtentX: NaN, maxExtentY: 1, maxPixelError: 1 },
  ] as const) {
    const verdict = AutoMovieGeometryMeshReduction.certifyProjectedError(certificate, badView);
    assert.equal(verdict.certified, false);
    assert.equal(verdict.reason, "invalid_view");
  }

  const nanDepth = AutoMovieGeometryMeshReduction.certifyProjectedError(certificate, {
    projection: "perspective",
    focalLengthX: 1000,
    focalLengthY: 1000,
    minDepth: NaN,
    maxExtentX: 1,
    maxExtentY: 1,
    maxPixelError: 1,
  });
  assert.equal(nanDepth.certified, false);
  assert.equal(nanDepth.reason, "no_depth_bound");
});

test("one reader gives each tier and certificate that a separate request gives", () => {
  const { positions, indices } = ball(10, 12, 24);
  const groups = indices.filter((_, i) => i % 3 === 0).map((v) => positions[3 * v]! < 0 ? 0 : 1);
  const locks = [40, 41];
  const request = { positions: positions.slice(), indices: indices.slice(), faceGroups: groups.slice(), expectedUses: 4 };
  const reader = AutoMovieGeometryMeshReduction.prepare({ ...request, lockedVertices: locks.values() });
  // The reader owns its copies, so these edits reach none of its answers.
  request.positions.fill(0);
  request.indices.fill(0);
  request.faceGroups.fill(0);
  const separate = (error: number, lockedVertices: number[]) =>
    AutoMovieGeometryMeshReduction.reduceCertified({
      positions, indices, faceGroups: groups, expectedUses: 4, error, lockedVertices,
    });
  const first = reader.reduceCertified(0.25);
  assert.ok(first.reduced !== null);
  const free: number = Array.from({ length: positions.length / 3 }, (_, v) => v)
    .find((v) => !first.reduced!.vertices.includes(v))!;
  for (const [error, extra] of [[1, []], [0.25, [free, free, -1]], [0.1, []], [0.25, []]] as const) {
    const tier = reader.reduceCertified(error, extra);
    assert.deepEqual(tier, separate(error, [...locks, ...extra]));
    if (extra.length > 0) assert.ok(tier.reduced === null || tier.reduced.vertices.includes(free));
  }
  assert.deepEqual(reader.reduceCertified(0.25), first);
  // Tiers that somebody else made, checked in both ways.
  for (const made of [0.05, 0.25, 1]) {
    const reduced = AutoMovieGeometryMeshReduction.reduce(positions, indices, made);
    for (const error of [0.1, 0.5])
      assert.deepEqual(
        reader.certify(reduced, error),
        AutoMovieGeometryMeshReduction.certify(positions, indices, reduced, error, {
          faceGroups: groups, lockedVertices: locks,
        }),
      );
  }
});

test("certifyAttributes refuses a turned diagonal that certify admits, up to the exact limit", () => {
  // The source has the diagonal from 1 to 2 and the tier the one from 0 to 3.
  const { positions, indices } = sheet(1);
  const turned = { vertices: [0, 1, 2, 3], indices: [0, 1, 3, 0, 3, 2] };
  const reader = AutoMovieGeometryMeshReduction.prepare({ positions, indices });
  assert.equal(reader.certify(turned, 0).certified, true);
  // The ends of one diagonal hold a value and those of the other none, so the middle
  // changes by the whole value.
  for (const [size, together, change] of [[1, false, 1], [4, false, 1], [2, true, Math.SQRT2]] as const) {
    const source: number[] = [0, 3, 3, 0].flatMap((value) => new Array<number>(size).fill(value));
    const ask = (limit: number) =>
      reader.certifyAttributes(turned, { distance: 0, attributes: [{ source, size, limit, together }] });
    const refused = ask(3 * change * (1 - 1e-9));
    assert.equal(refused.certified, false);
    assert.deepEqual([...refused.violating].sort(), [0, 1, 2, 3]);
    assert.equal(ask(3 * change * (1 + 1e-9)).certified, true, `${size}`);
    // The source itself changes nothing.
    assert.equal(reader.certifyAttributes(
      { vertices: [0, 1, 2, 3], indices }, { distance: 0, attributes: [{ source, size, limit: 0, together }] },
    ).certified, true);
  }
  // No limit of a turn admits a broken stream, and none is needed without one.
  const normals = { source: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], maxDegrees: Infinity };
  assert.equal(reader.certifyAttributes(
    turned, { distance: 0, attributes: [{ source: [0, 3, 3, 0], size: 1, limit: 1 }], normals },
  ).certified, false);
  assert.deepEqual(reader.certifyAttributes(turned, { distance: 0, attributes: [], normals }), {
    certified: true, violating: [], maxNormalAngleDegrees: 0, maxVertexNormalAngleDegrees: 0,
  });
});

test("certifyAttributes admits tiers of a ball whose streams follow it and bounds every sampled turn", () => {
  const radius: number = 10;
  const { positions, indices } = ball(radius, 12, 24);
  const reader = AutoMovieGeometryMeshReduction.prepare({ positions, indices });
  const slackDegrees: number = 0.5;
  for (const error of [0.25, 0.5, 1]) {
    const { reduced } = reader.reduceCertified(error);
    assert.ok(reduced !== null && reduced.indices.length < indices.length, String(error));
    // A stream that follows the place changes by at most the distance of the points.
    const place = { source: positions, size: 3, limit: 2 * error };
    const answer = reader.certifyAttributes(reduced, {
      distance: 2 * error, attributes: [place], normals: { source: positions, maxDegrees: 180, slackDegrees },
    });
    assert.equal(answer.certified, true, String(error));
    assert.ok(answer.maxVertexNormalAngleDegrees <= answer.maxNormalAngleDegrees);

    // From points of the source to the nearest of the tier, by a scan of all faces.
    const weights: Float64Array = new Float64Array(3);
    const corner = (v: number): [number, number, number] => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    let turn: number = 0;
    for (let i: number = 0; i < indices.length; i += 3)
      for (const point of sampleSimplex([0, 1, 2].map((k) => corner(indices[i + k]!)), 3)) {
        let least: number = Infinity;
        let facing: number[] = [];
        for (let f: number = 0; f < reduced.indices.length; f += 3) {
          const end = (k: number): [number, number, number] => corner(reduced.vertices[reduced.indices[f + k]!]!);
          const ends = [end(0), end(1), end(2)] as const;
          const squared: number = closestPointOnTriangle(...point, ...ends[0], ...ends[1], ...ends[2], weights);
          if (squared >= least) continue;
          least = squared;
          facing = [0, 1, 2].map((k) => ends.reduce((sum, place, e) => sum + weights[e]! * place[k]!, 0));
        }
        // The normals are the places, so the angle at the centre is the turn.
        const cosine: number = point.reduce((sum, x, k) => sum + x * facing[k]!, 0) /
          Math.hypot(...point) / Math.hypot(...facing);
        turn = Math.max(turn, Math.acos(Math.min(1, cosine)) * 180 / Math.PI);
      }
    assert.ok(turn <= answer.maxNormalAngleDegrees + 1e-5, `${turn} above ${answer.maxNormalAngleDegrees}`);
    // The turn of the ball's own normals over one point is far below the bend of its faces.
    assert.ok(answer.maxNormalAngleDegrees <= turn + 2 * slackDegrees + 1, `${answer.maxNormalAngleDegrees} for ${turn}`);
    assert.equal(reader.certifyAttributes(reduced, {
      distance: 2 * error, attributes: [], normals: { source: positions, maxDegrees: turn / 2 },
    }).certified, false);

    // A stream that jumps at one removed vertex names it, and a retry that keeps it holds there.
    const lost: number = positions.findIndex((_, v) => v < positions.length / 3 && !reduced.vertices.includes(v));
    const mark: number[] = Array.from({ length: positions.length / 3 }, (_, v) => +(v === lost));
    const marked = { distance: 2 * error, attributes: [{ source: mark, size: 1, limit: 0.5 }] };
    assert.deepEqual(reader.certifyAttributes(reduced, marked).violating, [lost]);
    assert.ok(reader.reduceCertified(error, [lost]).reduced?.vertices.includes(lost) ?? true);
    // Other streams and tiers in between leave the first answer as it was.
    assert.deepEqual(reader.certifyAttributes(reduced, {
      distance: 2 * error, attributes: [place], normals: { source: positions, maxDegrees: 180, slackDegrees },
    }), answer);
  }
});

test("certifyAttributes compares the rows that a tier draws itself, on kept vertices too", () => {
  const { positions, indices } = sheet(2);
  const reader = AutoMovieGeometryMeshReduction.prepare({ positions, indices });
  // The middle vertex 4 goes, and the tier lists the others in another order.
  const vertices: number[] = [8, 7, 6, 5, 3, 2, 1, 0];
  const faces: number[] = [0, 1, 3, 1, 2, 5, 5, 8, 7, 7, 6, 3, 1, 5, 7, 1, 7, 3];
  const reduced = { vertices, indices: faces.map((v) => vertices.indexOf(v)) };
  const source: number[] = Array.from({ length: 9 }, (_, v) => positions[3 * v]! + 2 * positions[3 * v + 2]!);
  const own: number[] = vertices.map((v) => source[v]!);
  const ask = (rows: number[], tier = reduced) => reader.certifyAttributes(
    tier, { distance: 0, attributes: [{ source, reduced: rows, size: 1, limit: 0.1 }] },
  );
  assert.equal(reader.certify(reduced, 0).certified, true);
  assert.equal(ask(own).certified, true);
  // The same rows under the numbers of the source belong to other vertices.
  assert.equal(ask(source).certified, false);
  // Every triangle can stay while a kept row moves.
  const whole = { vertices: [0, 1, 2, 3, 4, 5, 6, 7, 8], indices };
  for (const [move, holds] of [[0, true], [0.099, true], [0.101, false]] as const) {
    const rows: number[] = source.map((value, v) => value + (v === 4 ? move : 0));
    assert.equal(ask(rows, whole).certified, holds, String(move));
    assert.equal(ask(rows, whole).violating.includes(4), !holds);
  }
  // A vertex listed twice holds one row.
  const twice = { vertices: [...whole.vertices, 4], indices };
  assert.equal(ask([...source, source[4]!], twice).certified, true);
  assert.deepEqual(ask([...source, source[4]! + 0.01], twice).violating, [4]);
  // Too few rows and foreign vertices leave nothing to name.
  for (const refused of [
    ask(source.slice(1), whole),
    ask(source, { vertices: [0, 1, 9], indices: [0, 1, 2] }),
    ask(source, { vertices: [0, 1, 2], indices: [0, 1, 3] }),
  ])
    assert.deepEqual(refused, {
      certified: false, violating: [], maxNormalAngleDegrees: 180, maxVertexNormalAngleDegrees: 180,
    });
});

test.each([4, 8])("a reader reads its source once for all unprofitable tiers of a sheet of %i", (side) => {
  const { positions, indices } = sheet(side);
  let callerReads = 0;
  let ownReads = 0;
  const counted = (values: number[], visit: () => void): number[] => new Proxy(values, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) visit();
      return Reflect.get(target, key, receiver);
    },
  });
  const caller = counted(positions, () => { ++callerReads; });
  const from = Array.from;
  let reader: AutoMovieGeometryMeshReduction.IPrepared;
  Array.from = new Proxy(from, {
    apply(target, receiver, args) {
      const copy = Reflect.apply(target, receiver, args);
      return args[0] === caller ? counted(copy as number[], () => { ++ownReads; }) : copy;
    },
  });
  try {
    reader = AutoMovieGeometryMeshReduction.prepare({ positions: caller, indices, expectedUses: 1 });
  } finally {
    Array.from = from;
  }
  assert.equal(callerReads, positions.length);
  const first = reader.reduceCertified(0.5);
  // One pass for the digest and two for the bounds.
  assert.ok(ownReads > 0 && ownReads <= 3 * positions.length, String(ownReads));
  const once: number = ownReads;
  const others = [0.25, 0.125, 0.5].map((error) => reader.reduceCertified(error));
  assert.equal(ownReads, once);
  assert.equal(callerReads, positions.length);
  assert.equal(new Set(others.map(({ certificate }) => certificate.digest)).size, 3);
  assert.deepEqual(others[2], first);
});

test("a refused first candidate gives way to one at half of the error", () => {
  // Vertex 0 lies in the plane of 1, 2 and 3, and vertex 4 stands 0.04 above it.
  // Without 0 the edge from 1 to 3 passes 0.01 under the source at (1, 0, 0). Its
  // own middle is only 0.04 * 5 / 36 = 0.0056 off, where the reduction looks.
  const positions: number[] = [
    1, 0, 1, 0, 0, 0, 5, 0, 6, 10, 0, 0, 1, 0.04, -3,
    // A flat square whose middle may go at any error.
    21, 0, 1, 20, 0, 0, 20, 0, 2, 22, 0, 2, 22, 0, 0,
  ];
  const indices: number[] = [
    0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1,
    5, 6, 7, 5, 7, 8, 5, 8, 9, 5, 9, 6,
  ];
  const error: number = 0.008;
  const candidate = AutoMovieGeometryMeshReduction.reduce(positions, indices, error);
  assert.deepEqual(candidate.vertices, [1, 2, 3, 4, 6, 7, 8, 9]);
  assert.equal(
    AutoMovieGeometryMeshReduction.certify(positions, indices, candidate, error).reason,
    "forward_uncertified",
  );
  const tighter = AutoMovieGeometryMeshReduction.reduce(positions, indices, error / 2);
  assert.deepEqual(tighter.vertices, [0, 1, 2, 3, 4, 6, 7, 8, 9]);
  const { reduced, certificate } = AutoMovieGeometryMeshReduction.reduceCertified({ positions, indices, error });
  assert.deepEqual(reduced, tighter);
  assert.equal(certificate.certified, true);
  assert.equal(certificate.requestedError, error);
  assert.equal(certificate.twoSidedError, 0);
  assert.equal(certificate.reducedTriangleCount, 6);
});

test("group numbers of any kind keep the seam between two groups", () => {
  const { positions, indices } = sheet(4);
  const reduce = (low: number, high: number) => AutoMovieGeometryMeshReduction.reduceCertified({
    positions, indices, error: 1e-3,
    faceGroups: indices.filter((_, i) => i % 3 === 0).map((v) => positions[3 * v]! < 2 ? low : high),
  });
  const plain = reduce(0, 1);
  // Vertices 10 to 14 stand on the line x = 2 between the groups.
  assert.ok([11, 12, 13].every((v) => plain.reduced!.vertices.includes(v)));
  for (const [low, high] of [[-1, 0], [0, 2 ** 32], [-1, 2 ** 32 - 1], [0.25, 0.75], [2 ** 40, -(2 ** 40)]] as const)
    assert.deepEqual(reduce(low, high), plain, `${low} and ${high}`);
  for (const same of [-1, 2 ** 40, 0.5]) {
    const { vertices } = reduce(same, same).reduced!;
    assert.ok([11, 12, 13].every((v) => !vertices.includes(v)), String(same));
  }
});

test("a pixel limit is admitted exactly from the projected error upward", () => {
  const { certificate } = AutoMovieGeometryMeshReduction.reduceCertified({ ...sheet(4), error: 1e-3 });
  const one: bigint = countLeastUnits(1);
  let admitted = 0;
  let refused = 0;
  for (const [geometry, deformation, lens, depth, extent, near] of [
    // The focal lengths 3 and 4 give a length of 5 e (z + b) / z^2 pixels.
    [2 ** -10, 0, 0, 3, 1, 5 / 2304],
    [2 ** -10, 0, 0.1, 3, 1, 0.1 + 5 / 2304],
    [1, 0, 0, 4, 4, 2.5],
    [1, 2 ** -60, 0, 4, 4, 2.5],
    [1, 2 ** -60, 0.125, 4, 4, 2.625],
    [0.1, 0.2, 0.3, 0.7, 0.9, 0.3 + 1.5 * 1.6 / 0.49],
    // Quotients of numbers at both ends of the range.
    [2 ** -1000, 0, 0, 2 ** -1000, 2 ** -1000, 10],
    [2 ** 1000, 0, 0, 2 ** 1000, 0, 5],
    // Without a depth the length is 5 e.
    [1, 2 ** -60, 0, null, 0, 5],
    [0.1, 0.2, 0.3, null, 0, 1.8],
  ] as const) {
    const view = {
      focalLengthX: 3, focalLengthY: -4, deformationMargin: deformation, lensErrorPixels: lens,
      ...(depth === null
        ? { projection: "orthographic" as const }
        : { projection: "perspective" as const, minDepth: depth, maxExtentX: extent, maxExtentY: extent }),
    };
    const limits: number[] = [near];
    for (let step = 0; step < 4; ++step) {
      limits.push(adjacentFloat64(limits.at(-1)!, true));
      limits.unshift(adjacentFloat64(limits[0]!, false));
    }
    const error: bigint = countLeastUnits(geometry) + countLeastUnits(deformation);
    const [z, b] = depth === null ? [one, 0n] : [countLeastUnits(depth), countLeastUnits(extent)];
    // Whether a number of pixels is at least the length, without a quotient.
    const reaches = (pixels: number): boolean =>
      (countLeastUnits(pixels) - countLeastUnits(lens)) * z * z >= 5n * error * (z + b) * one;
    for (const maxPixelError of limits) {
      const verdict = AutoMovieGeometryMeshReduction.certifyProjectedError(
        { ...certificate, certified: true, twoSidedError: geometry, maxNormalAngleDegrees: 0 },
        { ...view, maxPixelError },
      );
      const holds: boolean = reaches(maxPixelError);
      assert.equal(verdict.certified, holds, `${geometry} ${deformation} ${depth}: ${maxPixelError}`);
      // The reported number bounds the length from above on either side.
      assert.ok(reaches(verdict.pixelError));
      if (holds) {
        assert.ok(verdict.pixelError <= maxPixelError);
        ++admitted;
      } else ++refused;
    }
  }
  assert.ok(admitted >= 10 && refused >= 10, `${admitted} ${refused}`);
});

test("reduce bounds collapse coordinate reads across N and 2N sheets and matches fresh across edit and undo", () => {
  const readsPerFace: number[] = [];
  for (const side of [4, 8] as const) {
    const { positions, indices } = sheet(side);
    const faceCount: number = indices.length / 3;
    let reads: number = 0;
    const counted = new Proxy(positions, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const reduced = AutoMovieGeometryMeshReduction.reduce(counted, indices, 1e-3);
    assert.equal(reduced.vertices.length, 4 * side);
    readsPerFace.push(reads / faceCount);

    // Edit interior vertex above error threshold, then undo and compare with fresh.
    const editedPositions: number[] = positions.slice();
    const midVertex: number = Math.floor(side / 2) * (side + 1) + Math.floor(side / 2);
    editedPositions[3 * midVertex + 1] = 1;
    const edited = AutoMovieGeometryMeshReduction.reduce(editedPositions, indices, 1e-3);
    assert.ok(edited.vertices.includes(midVertex));
    editedPositions[3 * midVertex + 1] = 0;
    const undone = AutoMovieGeometryMeshReduction.reduce(editedPositions, indices, 1e-3);
    assert.deepEqual(undone, AutoMovieGeometryMeshReduction.reduce(positions, indices, 1e-3));
  }
  // Local half-edge collapses keep reads per face bounded across N and 2N (subquadratic).
  assert.ok(readsPerFace[1]! <= readsPerFace[0]! * 2.5, JSON.stringify(readsPerFace));
});

test("certify keeps plain-array and Float64Array digests identical and avoids plain Array.from copies", () => {
  const { positions, indices } = sheet(4);
  const reduced = AutoMovieGeometryMeshReduction.reduce(positions, indices, 1e-3);
  const origFrom = Array.from;
  let fromCalls: number = 0;
  Array.from = ((...args: Parameters<typeof Array.from>) => {
    ++fromCalls;
    return origFrom(...args);
  }) as typeof Array.from;
  let plainCert: AutoMovieGeometryMeshReduction.ICertificate;
  try {
    plainCert = AutoMovieGeometryMeshReduction.certify(positions, indices, reduced, 1e-3);
  } finally {
    Array.from = origFrom;
  }
  // Only `locked` (Uint8Array) is converted via Array.from; plain `positions` and `indices` avoid copies.
  assert.equal(fromCalls, 1);
  const typedCert = AutoMovieGeometryMeshReduction.certify(
    Float64Array.from(positions),
    Uint32Array.from(indices),
    reduced,
    1e-3,
  );
  assert.deepEqual(typedCert, plainCert);
});

test("reduction accounts once for source bytes and unwinds every refused scratch phase", () => {
  const faces = Uint32Array.of(0, 1, 2);
  for (const side of [1, 2 ** 260]) {
    const positions = Float64Array.of(0, 0, 0, side, 0, 0, 0, side, 0);
    const expected = { vertices: [0, 1, 2], indices: [0, 1, 2] };
    assert.deepEqual(AutoMovieGeometryMeshReduction.reduce(positions, faces, 0), expected);
    const reservations = side === 1 ? [379, 12] : [379, 72, 12];
    for (const fail of [0, ...reservations.map((_, i) => i + 1), 0]) {
      const stack: number[] = [];
      const held: number[] = [];
      let bytes = 0;
      let operations = 0;
      const refused = new Error("capacity");
      const run = () => AutoMovieGeometryMeshReduction.reduce(positions, faces, 0, {
        reserve(size) {
          held.push(size);
          if (fail === held.length) throw refused;
          stack.push(size);
          return () => { assert.equal(stack.pop(), size); };
        },
        debit(resource, amount = 1) {
          if (resource === "traversed") bytes += amount;
          else operations += amount;
        },
      });
      if (fail) assert.throws(run, (error) => error === refused);
      else {
        assert.deepEqual(run(), expected);
        assert.equal(operations, 9 + 3 + 3 + 2 * 3);
      }
      assert.equal(bytes, positions.byteLength + faces.byteLength);
      assert.deepEqual(held, reservations.slice(0, fail || reservations.length));
      assert.deepEqual(stack, []);
    }
  }
});

test("a refused centre ranking releases scratch before another reduction", () => {
  const positions = Float64Array.of(0, 0, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1);
  const faces = Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const refused = new Error("operations");
  let live = 0;
  assert.throws(() => AutoMovieGeometryMeshReduction.reduce(positions, faces, 0.001, {
    reserve(bytes) {
      live += bytes;
      return () => { live -= bytes; };
    },
    debit(resource) {
      if (resource === "operations" && live > 0) throw refused;
    },
  }), (error) => error === refused);
  assert.equal(live, 0);
  assert.deepEqual(AutoMovieGeometryMeshReduction.reduce(positions, faces, 0.001).vertices, [1, 2, 3, 4]);
});

test("reserve enforces the overlapping ranking peak and releases it before compaction", () => {
  const positions = Float64Array.of(0, 0, 0, 2 ** 260, 0, 0, 0, 2 ** 260, 0);
  const indices = Uint16Array.of(0, 1, 2);
  // Two triples, one head, four vertex maps, three counters, three flags,
  // eleven coefficients per vertex and a three-component witness.
  const base = 4 * (6 + 1 + 12 + 3) + 3 + 8 * (33 + 3);
  const peak = base + positions.byteLength;
  const refused = new Error("overlapping scratch");
  for (const capacity of [peak, peak - 1, peak]) {
    const events: number[] = [];
    let live = 0;
    const run = () => AutoMovieGeometryMeshReduction.reduce(positions, indices, 0, {
      debit(resource, count = 1) {
        if (resource === "traversed") assert.equal(count, 78);
      },
      reserve(bytes) {
        events.push(bytes);
        if (live + bytes > capacity) throw refused;
        live += bytes;
        return () => {
          live -= bytes;
          events.push(-bytes);
          assert.ok(live >= 0);
        };
      },
    });
    if (capacity < peak) {
      assert.throws(run, (error) => error === refused);
      assert.deepEqual(events, [base, 72, -base]);
    } else {
      assert.deepEqual(run(), { vertices: [0, 1, 2], indices: [0, 1, 2] });
      assert.deepEqual(events, [base, 72, -72, -base, 12, -12]);
    }
    assert.equal(live, 0);
  }
});

test("debit refuses source, ranking, collapse and compaction without leaking a live fan", () => {
  const positions = Float64Array.of(0, 0, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1);
  const indices = Uint16Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const refused = new Error("logical budget");
  // One unlocked centre with four faces. Its chosen rim vertex has two.
  const prefix = [["traversed", 144], ["operations", 27], ["operations", 4],
    ["operations", 1], ["operations", 6]];
  for (const stop of [0, 1, 2, 3, 4, 5, -1, 0]) {
    const events: [string, number][] = [];
    let live = 0;
    let reservations = 0;
    const run = () => AutoMovieGeometryMeshReduction.reduce(positions, indices, 0.001, {
      reserve(bytes) {
        ++reservations;
        live += bytes;
        return () => { live -= bytes; };
      },
      debit(resource, count = 1) {
        events.push([resource, count]);
        if (events.length === stop || (stop === -1 && reservations > 0 && live === 0)) throw refused;
      },
    });
    if (stop === 0) {
      const result = run();
      assert.deepEqual(result.vertices, [1, 2, 3, 4]);
      assert.equal(result.indices.length, 6);
      assert.deepEqual(result, AutoMovieGeometryMeshReduction.reduce(positions, indices, 0.001));
    } else assert.throws(run, (error) => error === refused);
    assert.deepEqual(events.slice(0, 5), prefix.slice(0, stop > 0 ? stop : 5));
    assert.deepEqual(events.filter(([resource]) => resource === "traversed"), [["traversed", 144]]);
    if (stop <= 0) assert.deepEqual(events.at(-1), ["operations", 17]);
    if (stop === 1 || stop === 2) assert.equal(reservations, 0);
    assert.equal(live, 0);
  }
});

test("a throwing scale release still frees the earlier reduction hold before retry", () => {
  const positions = Float64Array.of(0, 0, 0, 2 ** 260, 0, 0, 0, 2 ** 260, 0);
  const indices = Uint16Array.of(0, 1, 2);
  const failure = new Error("scale release");
  for (const fail of [true, false]) {
    const released: number[] = [];
    let live = 0;
    const run = () => AutoMovieGeometryMeshReduction.reduce(positions, indices, 0, {
      reserve(bytes) {
        live += bytes;
        return () => {
          released.push(bytes);
          live -= bytes;
          if (fail && bytes === 72) throw failure;
        };
      },
      debit(resource, count = 1) {
        if (resource === "traversed") assert.equal(count, 78);
      },
    });
    if (fail) assert.throws(run, (error) => error === failure);
    else assert.deepEqual(run(), { vertices: [0, 1, 2], indices: [0, 1, 2] });
    assert.deepEqual(released, fail ? [72, 379] : [72, 379, 12]);
    assert.equal(live, 0);
  }
});

test("a refused rim splice unwinds a partially replaced fan without changing the source", () => {
  const positions = Float64Array.of(0, 0, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1);
  const indices = Uint16Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const before = [positions.slice(), indices.slice()];
  const failure = new Error("rim splice");
  for (const fail of [false, true, false]) {
    let live = 0;
    let pairs = 0;
    const run = () => AutoMovieGeometryMeshReduction.reduce(positions, indices, 0.001, {
      reserve(bytes) {
        live += bytes;
        return () => { live -= bytes; };
      },
      debit(resource, count = 1) {
        // Each of the four rim stars loses two faces, first scanning two entries and then one.
        if (resource === "operations" && count === 2 && ++pairs === 2 && fail) throw failure;
      },
    });
    if (fail) assert.throws(run, (error) => error === failure);
    else {
      const reduced = run();
      assert.deepEqual(reduced.vertices, [1, 2, 3, 4]);
      assert.deepEqual(reduced, AutoMovieGeometryMeshReduction.reduce(positions, indices, 0.001));
    }
    assert.equal(pairs, fail ? 2 : 4);
    assert.equal(live, 0);
    assert.deepEqual([positions, indices], before);
  }
});
