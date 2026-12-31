import assert from "node:assert/strict";
import { test } from "vitest";

import { faceLoftRing } from "./faceLoftRing";
import { prepareLoftGraph } from "./prepareLoftGraph";
import { rateLoftFace } from "./rateLoftFace";
import { readLoftRing } from "./readLoftRing";
import { untangleLoftFaces } from "./untangleLoftFaces";

test("the sum round a vertex has the slope and the bend that it tells, on open and on turned faces", () => {
  const rim = [[1, 0.1, 0.2], [0.3, 1.1, -0.1], [-0.9, 0.4, 0.1], [-0.2, -1, 0]];
  const positions = Float64Array.from([[0, 0, 0], ...rim].flat());
  const normals = Float64Array.from([[0, 0, 1], [0.6, 0, 0.8], [0, 0, 1], [0, -0.6, 0.8], [0, 0, 1]].flat());
  const sides = rim.flatMap((_, i) => [i + 1, (i + 1) % rim.length + 1]);
  const place = (u: number, v: number) =>
    ({ positions, facing: faceLoftRing({ normals, vertex: 0, sides }), at: [u, v, 0], sides, round: 0.1 }) as const;
  const read = (u: number, v: number) => readLoftRing({ ...place(u, v), axes: [[1, 0, 0], [0, 1, 0]] });
  const h = 1e-4;
  // Within the rim, and beyond a side of it.
  for (const [u, v] of [[0.1, 0.05], [1.4, 0.9]] as const) {
    const [sum, gu, gv, uu, uv, vv] = read(u, v);
    const [east, west, north, south] = [read(u + h, v), read(u - h, v), read(u, v + h), read(u, v - h)];
    const close = (told: number, seen: number) => assert.ok(Math.abs(told - seen) <= 1e-5 * (1 + Math.abs(told)), `${told} for ${seen}`);
    assert.ok(sum > 0);
    assert.deepEqual(readLoftRing(place(u, v)), [sum, 0, 0, 0, 0, 0]);
    close(gu, (east[0] - west[0]) / (2 * h));
    close(gv, (north[0] - south[0]) / (2 * h));
    close(uu, (east[1] - west[1]) / (2 * h));
    close(uv, (east[2] - west[2]) / (2 * h));
    close(vv, (north[2] - south[2]) / (2 * h));
  }
});

/** A flat grid of triangles whose rim stands still, with its inner vertices moved. */
function lay(across: number, up: number, moved: (x: number, y: number) => readonly [number, number]) {
  const [wide, count] = [across + 1, (across + 1) * (up + 1)];
  const flat: number[] = Array.from({ length: count }, (_, id) => [id % wide, Math.floor(id / wide), 0]).flat();
  const isRim = (id: number): boolean => id % wide % across === 0 || Math.floor(id / wide) % up === 0;
  const positions = Float64Array.from(flat);
  for (let id = 0; id < count; ++id) if (!isRim(id)) positions.set(moved(flat[3 * id]!, flat[3 * id + 1]!), 3 * id);
  const normals = Float64Array.from(flat, (_, i) => Number(i % 3 === 2));
  const indices = Uint32Array.from(Array.from({ length: across * up }, (_, k) => {
    const id = Math.floor(k / across) * wide + k % across;
    return [id, id + 1, id + wide + 1, id, id + wide + 1, id + wide];
  }).flat());
  const graph = prepareLoftGraph(indices, new Int32Array(count), count);
  const turned = (): number[] => Array.from({ length: indices.length / 3 }, (_, f) => 3 * f)
    .filter((f) => rateLoftFace(indices, positions, normals, f) <= 0);
  const accepted: Map<number, readonly number[]> = new Map();
  const events: (readonly [work: string, id: number])[] = [];
  const run = (landed: boolean = true): number => untangleLoftFaces({
    indices, positions, normals, graph, count, observe: (work, id) => events.push([work, id]),
    faces: turned().map((f) => indices[f]!),
    formOf: (face) => rateLoftFace(indices, positions, normals, face),
    // The skin is the plane, and what stands on the rim comes back to its place.
    land: (id, [x, y]) => {
      const point: readonly [number, number, number] = isRim(id) ? [flat[3 * id]!, flat[3 * id + 1]!, 0] : [x, y, 0];
      return { landed, point, normal: [0, 0, 1], accept: () => accepted.set(id, point) };
    },
    put: (id, point, normal) => {
      positions.set(point, 3 * id);
      normals.set(normal, 3 * id);
    },
  });
  const beside = (id: number): Set<number> => new Set(Array.from(
    graph.incident.subarray(graph.starts[id]!, graph.starts[id + 1]!), (f) => Array.from(indices.subarray(f, f + 3)),
  ).flat());
  return { count, flat, isRim, positions, turned, accepted, run, events, beside };
}

test("the faces of a ring are faced once until one of its vertices moves, and a landing reads no slope", () => {
  const net = lay(16, 10, (x, y) => [x, y >= 2 && y <= 6 && x >= 4 && x <= 12 ? y + 5 : y]);
  const landings: number = net.run();
  const count = (work: string): number => net.events.filter(([one]) => one === work).length;
  /** Rings that nothing has moved in since they were faced. */
  const known: Set<number> = new Set();
  net.events.forEach(([work, id], i) => {
    if (work === "move") for (const other of net.beside(id)) known.delete(other);
    // The facing of a landing goes with its own reading, and stays where the vertex does.
    const isLanding: boolean = work === "face" && net.events[i + 1]![0] === "sum";
    if (work === "face" && !isLanding) {
      assert.ok(!known.has(id), `${id} is faced again`);
      known.add(id);
    }
    if (work === "move") known.add(id);
  });
  assert.ok(count("sum") <= landings);
  // A facing for each reading, as it was, is more than twice as many.
  assert.ok(2 * count("face") < count("slope") + count("sum"), `${count("face")} for ${count("slope")} and ${count("sum")}`);
});

test("rows that are pushed past each other unfold together, and the rim stays", () => {
  // The rows from 2 to 6 go up by five in the middle, past the rows above them.
  const net = lay(16, 10, (x, y) => [x, y >= 2 && y <= 6 && x >= 4 && x <= 12 ? y + 5 : y]);
  const folded: number = net.turned().length;
  assert.ok(folded > 10, `${folded}`);
  const landings: number = net.run();
  assert.deepEqual(net.turned(), []);
  assert.ok(landings < 60 * 3 * net.count, `${landings}`);
  for (let id = 0; id < net.count; ++id) {
    const at = Array.from(net.positions.subarray(3 * id, 3 * id + 3));
    if (net.isRim(id)) assert.deepEqual(at, net.flat.slice(3 * id, 3 * id + 3));
    // Only the last place of a vertex is told to the caller.
    if (net.accepted.has(id)) assert.deepEqual(net.accepted.get(id), at);
  }
});

test("a fold moves only the vertices near it", () => {
  const net = lay(40, 10, (x, y) => [x, x === 5 && y === 5 ? 7.5 : y]);
  assert.ok(net.turned().length > 0);
  net.run();
  assert.deepEqual(net.turned(), []);
  for (let id = 0; id < net.count; ++id) if (net.flat[3 * id]! > 11)
    assert.deepEqual(Array.from(net.positions.subarray(3 * id, 3 * id + 3)), net.flat.slice(3 * id, 3 * id + 3));
});

test("no vertex is left where it did not reach the skin", () => {
  const net = lay(16, 10, (x, y) => [x, y >= 2 && y <= 6 && x >= 4 && x <= 12 ? y + 5 : y]);
  const before = net.positions.slice();
  net.run(false);
  assert.deepEqual(net.positions, before);
  assert.equal(net.accepted.size, 0);
});

test("halving line search evaluates energy without computing gradient and Hessian", () => {
  const net = lay(16, 10, (x, y) => [x, y >= 2 && y <= 6 && x >= 4 && x <= 12 ? y + 5 : y]);
  net.run();
  assert.deepEqual(net.turned(), []);
  const slopes: number = net.events.filter(([one]) => one === "slope").length;
  // NM27 positive control: pre-fix recomputed gradient+Hessian at every halving probe (4871);
  // post-fix evaluates energy-only readLoftRing during line search and skips final-step derivatives (3765).
  assert.ok(slopes <= 4000, `expected <= 4000 slope solves, got ${slopes}`);
});

test("caches visited face forms across shared corners on clean disjoint triangles for 8 and 16 faces", () => {
  for (const faceCount of [8, 16]) {
    const vertCount: number = 3 * faceCount;
    const indices: Uint32Array = new Uint32Array(vertCount);
    const positions: Float64Array = new Float64Array(3 * vertCount);
    const normals: Float64Array = new Float64Array(3 * vertCount);
    const owners: Int32Array = new Int32Array(vertCount);
    const seedFaces: number[] = [];
    for (let t: number = 0; t < faceCount; ++t) {
      const base: number = 3 * t;
      indices.set([base, base + 1, base + 2], base);
      const x: number = 4 * t;
      positions.set([x, 0, 0, x + 1, 0, 0, x, 1, 0], 3 * base);
      normals.set([0, 0, 1, 0, 0, 1, 0, 0, 1], 3 * base);
      seedFaces.push(base);
    }
    const graph = prepareLoftGraph(indices, owners, vertCount);
    let formCalls: number = 0;
    const landings: number = untangleLoftFaces({
      indices,
      positions,
      normals,
      graph,
      count: vertCount,
      faces: seedFaces,
      formOf: (face) => {
        ++formCalls;
        return rateLoftFace(indices, positions, normals, face);
      },
      land: (_id, point) => ({ landed: true, point, normal: [0, 0, 1] }),
      put: (id, point, normal) => {
        positions.set(point, 3 * id);
        normals.set(normal, 3 * id);
      },
    });
    assert.equal(landings, 0);
    // Pre-fix called formOf once per corner (3 * faceCount); visited-face cache calls formOf once per face (faceCount).
    assert.equal(formCalls, faceCount, `expected ${faceCount} formOf calls, got ${formCalls}`);
  }
});

test("keeps unseeded components untouched and cascades rollback when restoring one corner folds a neighbour", () => {
  // 1. Disconnected unseeded clean components receive zero formOf calls and zero setup bytes.
  for (const seeded of [8, 16]) {
    const totalTris: number = seeded * 2;
    const vertCount: number = 3 * totalTris;
    const indices: Uint32Array = new Uint32Array(vertCount);
    const positions: Float64Array = new Float64Array(3 * vertCount);
    const normals: Float64Array = new Float64Array(3 * vertCount);
    const seedVerts: number[] = [];
    for (let t: number = 0; t < totalTris; ++t) {
      const base: number = 3 * t;
      indices.set([base, base + 1, base + 2], base);
      const x: number = 4 * t;
      positions.set([x, 0, 0, x + 1, 0, 0, x + 0.5, Math.sqrt(3) / 2, 0], 3 * base);
      normals.set([0, 0, 1, 0, 0, 1, 0, 0, 1], 3 * base);
      if (t < seeded) seedVerts.push(base);
    }
    const graph = prepareLoftGraph(indices, new Int32Array(vertCount), vertCount);
    let formCalls: number = 0;
    let unseededCalls: number = 0;
    const before = positions.slice();
    const landings: number = untangleLoftFaces({
      indices,
      positions,
      normals,
      graph,
      count: vertCount,
      faces: seedVerts,
      formOf: (face) => {
        ++formCalls;
        if (face >= 3 * seeded) ++unseededCalls;
        return rateLoftFace(indices, positions, normals, face);
      },
      land: (_id, point) => ({ landed: true, point, normal: [0, 0, 1] }),
      put: (id, point, normal) => {
        positions.set(point, 3 * id);
        normals.set(normal, 3 * id);
      },
    });
    assert.equal(landings, 0);
    assert.equal(formCalls, seeded);
    assert.equal(unseededCalls, 0);
    assert.deepEqual(positions, before);
  }

  // 2. Cascading rollback across reflected halves: A (0) moves to 3.6 (folding sound face T_A_right),
  // B (1) moves into A's vacated region at 2.7 (keeping T_AB positive). Rollback restores A to 2.5,
  // which flips T_AB negative, requiring invalidated cached ratings to cascade rollback to B -> 1.5.
  for (const symmetric of [false, true]) {
    const half: number = 10;
    const total: number = symmetric ? 2 * half : half;
    const baseHalf: readonly (readonly [number, number, number])[] = [
      [2.5, 0, 0], // 0: A
      [1.5, 0, 0], // 1: B
      [2.6, 1, 0], // 2: top bridge
      [2.6, -1, 0], // 3: bottom bridge
      [2.8, 1, 0], // 4: left-fold wall top
      [2.8, -1, 0], // 5: left-fold wall bottom
      [3.5, -1, 0], // 6: right-sound wall bottom
      [3.5, 1, 0], // 7: right-sound wall top
      [1.4, 1, 0], // 8: left-sound wall top of B
      [1.4, -1, 0], // 9: left-sound wall bottom of B
    ];
    const fixed: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < half; ++id) {
      const [x, y, z] = baseHalf[id]!;
      fixed.set([x, y, z], 3 * id);
      if (symmetric) fixed.set([-x, y, z], 3 * (half + id));
    }
    const positions: Float64Array = fixed.slice();
    const normals: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < total; ++id) normals[3 * id + 2] = 1;
    const halfTris: readonly number[] = [
      0, 4, 5, // initially folded (-0.6)
      0, 6, 7, // initially sound (+2.0), folded when A -> 3.6
      0, 2, 1, // shared T_AB_top (+1.0), flips when A rolls back while B at 2.7
      0, 1, 3, // shared T_AB_bot (+1.0)
      1, 8, 9, // sound (+0.2) pushing B right
      1, 2, 8, // sound (+1.2)
      1, 9, 3, // sound (+1.2)
    ];
    const tris: number[] = [...halfTris];
    if (symmetric) {
      for (let f: number = 0; f < halfTris.length; f += 3) {
        tris.push(half + halfTris[f]!, half + halfTris[f + 2]!, half + halfTris[f + 1]!);
      }
    }
    const indices: Uint32Array = Uint32Array.from(tris);
    const graph = prepareLoftGraph(indices, new Int32Array(total), total);
    const movedVertices: Set<number> = new Set();
    let acceptedCallbacks: number = 0;
    untangleLoftFaces({
      indices,
      positions,
      normals,
      graph,
      count: half,
      faces: [0],
      formOf: (face) => rateLoftFace(indices, positions, normals, face),
      observe: (work, id) => {
        if (work === "move") movedVertices.add(id);
      },
      land: (id) => {
        if (id === 0) {
          return { landed: true, point: [3.6, 0, 0], normal: [0, 0, 1], accept: () => { ++acceptedCallbacks; } };
        }
        if (id === 1) {
          return { landed: true, point: [2.7, 0, 0], normal: [0, 0, 1], accept: () => { ++acceptedCallbacks; } };
        }
        return {
          landed: true,
          point: [fixed[3 * id]!, fixed[3 * id + 1]!, fixed[3 * id + 2]!],
          normal: [0, 0, 1],
        };
      },
      put: (id, point, normal) => {
        positions.set(point, 3 * id);
        normals.set(normal, 3 * id);
        if (symmetric) {
          positions.set([-point[0], point[1], point[2]], 3 * (id + half));
          normals.set([-normal[0], normal[1], normal[2]], 3 * (id + half));
        }
      },
    });
    // Both A and B must have moved during untangle, then both rolled back together.
    assert.ok(movedVertices.has(0) && movedVertices.has(1), `expected both 0 and 1 to move (${symmetric})`);
    assert.equal(acceptedCallbacks, 0);
    assert.deepEqual(positions, fixed);
    // Every initially sound face (all except face 0 and its reflection) stays strictly positive.
    for (let f: number = 0; f < indices.length; f += 3) {
      if (f === 0 || (symmetric && f === halfTris.length)) continue;
      assert.ok(rateLoftFace(indices, positions, normals, f) > 0, `face ${f} remained folded (${symmetric})`);
    }
  }
});
