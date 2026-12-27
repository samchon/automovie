import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly as Assembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createSignedMeshQuery } from "../mesh-signed-query/createSignedMeshQuery";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolid } from "./ILoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** A ball of radius 10 around a place on the x axis. */
function ball(x: number, detail: number = 1.5): ILoftSolid {
  return prepareLoftSolid({
    detail,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = 10 * Math.sin(level);
        return [x + wide * Math.cos(turn), -10 * Math.cos(level), wide * Math.sin(turn)];
      });
    }),
    start: [x, -10, 0],
    end: [x, 10, 0],
  });
}

/** The place of a part that is reflected across x = 0. */
const REFLECTED: ILoftFrame = { axes: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };

const part = (name: string, solid: ILoftSolid, frame: ILoftFrame | null = null): ILoftComposition.IPart =>
  ({ type: "part", name, solid, frame, root: 0 });

test("contours straight and tapered rings with one projection per face in each search", (): void => {
  // The bounds count for each search, so one fineness shows them as well as another.
  for (const slope of [0, 0.25]) {
    const solid = prepareLoftSolid({
      detail: 0.25, start: [0, -2.5, 0], end: [0, 2.5, 0],
      rows: Array.from({ length: 9 }, (_, i) => {
        const y: number = (i - 4) / 2;
        const r: number = 1 - slope * y;
        return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => [
          r * cosBinary64(j * Math.PI / 6), y, r * sinBinary64(j * Math.PI / 6),
        ]);
      }),
    });
    const seen = new Uint32Array(solid.triangles.length / 3);
    let searches: number = 0;
    let visits: number = 0;
    let projected: number = 0;
    let repeated: number = 0;
    let coordinates: number = 0;
    let readPoints: number = 0;
    const coefficients = new Proxy(solid.triangleCoeffs!, {
      get(target, key): unknown {
        if (typeof key === "string") {
          const index: number = Number(key);
          if (index % 16 === 0) {
            const face: number = index / 16;
            ++visits;
            if (seen[face] === searches) ++repeated;
            seen[face] = searches;
          }
          if (index % 16 === 12) ++projected;
        }
        return Reflect.get(target, key, target);
      },
    });
    const positions = new Proxy(solid.positions, {
      get(target, key): unknown {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++coordinates;
        return Reflect.get(target, key, target);
      },
    });
    const measured: ILoftSolid = {
      ...solid,
      get positions(): Float64Array { ++readPoints; return positions; },
      get triangleCoeffs(): Float64Array { ++searches; return coefficients; },
    };
    const mesh = contourLoftComposition(part("shell", measured));
    const direct = contourLoftComposition(part("shell", { ...solid, triangleCoeffs: undefined }));
    assert.deepEqual(mesh, direct);
    assert.equal(repeated, 0);
    assert.ok(projected > 0 && projected < visits);
    assert.ok(visits < searches * seen.length);
    // A search opens the corners twice at most, for the side of the point and for the
    // answer, and once more for each face it has projected and must compare exactly.
    assert.ok(readPoints <= 2 * searches + projected, JSON.stringify({ readPoints, searches, projected }));
    // Without prepared coefficients it would read nine coordinates of every face it
    // visits and of the answer. With them, side and answer together cost no more.
    assert.ok(coordinates <= 9 * (visits + searches), JSON.stringify({ coordinates, visits, searches }));
    const query = createSignedMeshQuery({
      positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null,
    }, { boundary: "closed" });
    assert.ok(query([0, 0, 0]).signedDistance < 0);
    assert.ok(query([2, 0, 0]).signedDistance > 0);
  }
});

test("a symmetric composition keeps each half on its own side of the plane, however narrow its crease", () => {
  let readings: number = 0;
  let needed: number = 0;
  // The balls meet in a circle of the radius sqrt(100 - x * x), from 6 down to 2.
  for (const x of [8, 9, 9.5, 9.8]) {
    const source: ILoftSolid = ball(x);
    const solid: ILoftSolid = {
      ...source,
      get charts(): Float64Array { ++readings; return source.charts; },
    };
    const mesh: ILoftMesh = contourLoftComposition({
      type: "union", radius: 0.2, children: [part("ball", solid), part("ball.right", solid, REFLECTED)],
    }, true);
    const half: number = mesh.positions.length / 2;
    for (let i = 0; i < half; i += 3) {
      assert.ok(mesh.positions[i]! > 0, `vertex ${i / 3} of ${x} lies at ${mesh.positions[i]}`);
      assert.equal(mesh.positions[half + i], -mesh.positions[i]!);
      assert.equal(mesh.positions[half + i + 1], mesh.positions[i + 1]);
      assert.equal(mesh.positions[half + i + 2], mesh.positions[i + 2]);
      assert.equal(mesh.partners![i / 3], (half + i) / 3);
      assert.equal(mesh.partners![(half + i) / 3], i / 3);
    }
    // The faces across the plane keep their winding, so the closed mesh has one inside.
    const query = createSignedMeshQuery({
      positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null,
    }, { boundary: "closed" });
    assert.ok(query([x, 0, 0]).signedDistance < -1, `right lobe interior at x=${x}`);
    assert.ok(query([-x, 0, 0]).signedDistance < -1, `left lobe interior at x=${x}`);
    assert.ok(query([0, 0, 0]).signedDistance < 0, `bridge interior at x=${x}`);
    assert.ok(query([0, 20, 0]).signedDistance > 5, `exterior above bridge at x=${x}`);
    // Verify single connected outward component, Euler chi = 2, simple manifold edges,
    // nondegenerate faces, positive signed volume, and mirrored part provenance.
    const vertCount: number = mesh.positions.length / 3;
    const faceCount: number = mesh.indices.length / 3;
    const directed: Map<string, number> = new Map();
    const undirected: Set<string> = new Set();
    const parent: Int32Array = Int32Array.from({ length: vertCount }, (_, v) => v);
    const find = (v: number): number => {
      while (parent[v] !== v) {
        parent[v] = parent[parent[v]!]!;
        v = parent[v]!;
      }
      return v;
    };
    let volume6: number = 0;
    for (let i: number = 0; i < mesh.indices.length; i += 3) {
      const a: number = mesh.indices[i]!;
      const b: number = mesh.indices[i + 1]!;
      const c: number = mesh.indices[i + 2]!;
      const ax: number = mesh.positions[3 * a]!;
      const ay: number = mesh.positions[3 * a + 1]!;
      const az: number = mesh.positions[3 * a + 2]!;
      const bx: number = mesh.positions[3 * b]!;
      const by: number = mesh.positions[3 * b + 1]!;
      const bz: number = mesh.positions[3 * b + 2]!;
      const cx: number = mesh.positions[3 * c]!;
      const cy: number = mesh.positions[3 * c + 1]!;
      const cz: number = mesh.positions[3 * c + 2]!;
      const ux: number = bx - ax;
      const uy: number = by - ay;
      const uz: number = bz - az;
      const vx: number = cx - ax;
      const vy: number = cy - ay;
      const vz: number = cz - az;
      const area2: number = Math.hypot(
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      );
      assert.ok(area2 > 0, `degenerate face ${i / 3} on x=${x}`);
      volume6 +=
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx);
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
        const key: string = `${u},${v}`;
        directed.set(key, (directed.get(key) ?? 0) + 1);
        undirected.add(u < v ? `${u},${v}` : `${v},${u}`);
        const ru: number = find(u);
        const rv: number = find(v);
        if (ru !== rv) parent[ru] = rv;
      }
    }
    assert.ok(volume6 > 0, `positive signed volume for x=${x}`);
    for (const [edge, times] of directed) {
      const [u, v] = edge.split(",");
      assert.equal(times, 1, `edge ${edge} appeared ${times} times on x=${x}`);
      assert.equal(directed.get(`${v},${u}`), 1, `edge ${edge} missing opposite twin on x=${x}`);
    }
    const roots: Set<number> = new Set();
    for (let v: number = 0; v < vertCount; ++v) roots.add(find(v));
    assert.equal(roots.size, 1, `single connected component on x=${x}`);
    assert.equal(vertCount - undirected.size + faceCount, 2, `Euler chi = 2 on x=${x}`);
    const halfVerts: number = vertCount / 2;
    for (let v: number = 0; v < halfVerts; ++v) {
      const ownName: string = mesh.parts[mesh.owners[v]!]!;
      const twinName: string = mesh.parts[mesh.owners[halfVerts + v]!]!;
      assert.equal(twinName, ownName === "ball" ? "ball.right" : "ball");
    }
    assert.deepEqual(mesh.charts.subarray(vertCount), mesh.charts.subarray(0, vertCount));
    needed += halfVerts;
  }
  assert.ok(readings <= needed, JSON.stringify({ readings, needed }));
});

test("a smooth skin asks for no reading that a neighbour or the last step has already", (): void => {
  let reads: number = 0;
  const counted = (solid: ILoftSolid): ILoftSolid => ({
    ...solid,
    get nodeSlabs(): Float64Array | undefined {
      ++reads;
      return solid.nodeSlabs;
    },
  });
  const mesh: ILoftMesh = contourLoftComposition({
    type: "union", radius: 2, children: [part("left", counted(ball(-8))), part("right", counted(ball(8)))],
  });
  const count: number = mesh.positions.length / 3;
  assert.equal(mesh.turned.count, 0);
  // A vertex stands for one cell and two crossed edges. The cell and its share of the coarser ones
  // take four readings, its share of the corners two and a half, the two edges about one each and the
  // landing two at most. A search reads the slabs twice.
  assert.ok(reads / 2 < 10.5 * count, `${reads / 2} for ${count}`);
});

test("a symmetric composition on one part finds the opposite chart without reading normals again", (): void => {
  const solid: ILoftSolid = ball(0);
  let writingCharts: boolean = false;
  let extra: number = 0;
  const measured: ILoftSolid = {
    ...solid,
    get charts(): Float64Array { writingCharts = true; return solid.charts; },
    get normals(): Float64Array {
      if (writingCharts) ++extra;
      return solid.normals;
    },
  };
  const mesh: ILoftMesh = contourLoftComposition(part("shell", measured), true);
  const half: number = mesh.owners.length / 2;
  assert.ok(half > 0);
  assert.deepEqual(mesh.owners.subarray(half), mesh.owners.subarray(0, half));
  assert.notDeepEqual(mesh.charts.subarray(2 * half), mesh.charts.subarray(0, 2 * half));
  assert.equal(extra, 0);
});

test("no face lies turned over where cells of very different sizes meet, and the crease stays", () => {
  // A coarse ball and a fine one cross in a circle on the plane x = 0.
  const mesh: ILoftMesh = contourLoftComposition({
    type: "union",
    radius: 0,
    children: [part("coarse", ball(-6, 3)), part("fine", ball(6, 0.4))],
  });
  assert.deepEqual(mesh.turned, { count: 0, at: null });
  const edges: Map<string, number> = new Map();
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [mesh.indices[i + k]!, mesh.indices[i + (k + 1) % 3]!];
      edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1);
    }
  for (const [edge, times] of edges) {
    const [a, b] = edge.split(",");
    assert.equal(times, 1, `edge ${edge} appeared ${times} times`);
    assert.equal(edges.get(`${b},${a}`), 1, `edge ${edge} is open or non-manifold`);
  }
  // The circle has the radius 8, and both balls reach it.
  let least: number = Infinity;
  for (let i = 0; i < mesh.positions.length; i += 3)
    if (Math.abs(mesh.positions[i]!) < 0.4)
      least = Math.min(
        least,
        Math.hypot(mesh.positions[i + 1]!, mesh.positions[i + 2]!),
      );
  assert.ok(Math.abs(least - 8) < 0.4, `the crease lies at ${least}`);
});

/** Two balls that cross in a wide, a middle and a narrow circle, with cells alike and unlike beside it. */
const CROSSINGS = (["union", "difference"] as const).flatMap((type) =>
  [9, 13, 17].flatMap((apart) =>
    ([[0.8, 0.8], [3, 0.8], [0.8, 3]] as const).map(([first, second]) => {
      const one: ILoftSolid = ball(-apart / 2, first);
      return {
        name: `${type} ${apart} ${first}/${second}`, type, apart, one,
        pair: [part("one", one), part("other", ball(apart / 2, second))],
        centres: [[-apart / 2, 0, 0], [apart / 2, 0, 0]] as AutoMovieVector3Tuple[],
      };
    })));

/** Distances at which two balls meet almost back to back, in a circle of the radius 2.2 and 1, and at which they pass 0.1 apart. */
const TOUCHES: readonly number[] = [19.5, 19.9, 20.1];

test("no face lies turned over along a crease, whatever the cells beside it", () => {
  const wrong: Record<string, unknown> = {};
  for (const { name, type, pair, centres } of CROSSINGS) {
    const mesh: ILoftMesh = contourLoftComposition({ type, radius: 0, children: pair });
    const opposed: string[] = listOpposed(mesh, type, centres);
    if (mesh.turned.count || opposed.length) wrong[name] = { ...mesh.turned, opposed };
  }
  assert.deepEqual(wrong, {});
});

test("where three creases meet, one vertex stands in the corner and no face lies turned over", () => {
  assert.deepEqual(CROSSINGS.flatMap(judgeCorners), []);
});

/** What lies turned over, or cuts a corner off, where a third ball joins two that cross. */
function judgeCorners({ name, type, apart, one, pair, centres }: (typeof CROSSINGS)[number]): unknown[] {
  const third: ILoftFrame = { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [apart / 2, 9, 3] };
  const mesh: ILoftMesh = contourLoftComposition({
    type, radius: 0, children: [...pair, part("third", one, third)],
  });
  const opposed: string[] = listOpposed(mesh, type, [...centres, [0, 9, 3]]);
  // The balls have the radius 10, so all three meet on x = 0, at one depth towards the
  // third middle and as far to either side of it.
  const long: number = Math.sqrt(90);
  const depth: number = (90 - apart * apart / 4) / (2 * long);
  const side: number = Math.sqrt(100 - apart * apart / 4 - depth * depth);
  const missed: number[] = [side, -side].map((s) => {
    const [y, z]: [number, number] = [(9 * depth - 3 * s) / long, (3 * depth + 9 * s) / long];
    let least: number = Infinity;
    for (let i: number = 0; i < mesh.positions.length; i += 3)
      least = Math.min(least, hypotBinary64(mesh.positions[i]!, mesh.positions[i + 1]! - y, mesh.positions[i + 2]! - z));
    return least;
  });
  // A corner that is cut off lies farther than half of the finest cell from every vertex.
  return mesh.turned.count || opposed.length || Math.max(...missed) > 0.4
    ? [{ name, ...mesh.turned, opposed, missed }]
    : [];
}

test("no face lies turned over where two skins just touch without a blend", () => {
  assert.deepEqual(TOUCHES.flatMap((apart) => judgePair(apart, 0)), []);
});

test("no face lies turned over where two skins run almost along each other", () => {
  // The skins of two balls of the radius 10 meet at 6, 23 and 41 degrees.
  assert.deepEqual([1, 4, 7].flatMap((apart) => [0, 3].flatMap((radius) => judgePair(apart, radius))), []);
});

test("no face lies turned over where a blend joins two skins that just touch", () => {
  assert.deepEqual(TOUCHES.flatMap((apart) => judgePair(apart, 3)), []);
});

/** What lies turned over in the union of two balls whose centres are this far apart. */
function judgePair(apart: number, radius: number): unknown[] {
  const mesh: ILoftMesh = contourLoftComposition({
    type: "union", radius, children: [part("one", ball(-apart / 2, 0.8)), part("other", ball(apart / 2, 0.8))],
  });
  // A blend lies on neither ball, so only the mesh itself can judge it.
  const opposed: string[] = radius ? [] : listOpposed(mesh, "union", [[-apart / 2, 0, 0], [apart / 2, 0, 0]]);
  const doubled: number = countDoubled(mesh);
  return mesh.turned.count || opposed.length || doubled ? [{ apart, radius, ...mesh.turned, opposed, doubled }] : [];
}

/** How many edges do not join two faces that run opposite ways along them. */
function countDoubled({ indices }: ILoftMesh): number {
  const edges: Map<string, number> = new Map();
  indices.forEach((from, i): void => {
    const edge: string = `${from},${indices[i % 3 === 2 ? i - 2 : i + 1]!}`;
    edges.set(edge, (edges.get(edge) ?? 0) + 1);
  });
  return [...edges].filter(([edge, times]) => times > 1 || !edges.has(edge.split(",").reverse().join())).length;
}

test("no face lies turned over along a thin rim, however it lies on the cells", () => {
  // A ball less another one leaves rims of 11 and 17 degrees.
  assert.deepEqual([2, 3].flatMap((apart) => ([[0.8, 0.8], [2, 0.8], [0.8, 2]] as const).flatMap(([first, second], k) => {
    const [u, v]: [number, number] = [0.3 + 0.5 * k, 0.2 + 0.37 * k];
    const [cu, su, cv, sv] = [cosBinary64(u), sinBinary64(u), cosBinary64(v), sinBinary64(v)] as const;
    const frame: ILoftFrame = { axes: [[cu, su, 0], [-su * cv, cu * cv, sv], [su * sv, -cu * sv, cv]], origin: [0, 0, 0] };
    const { turned }: ILoftMesh = contourLoftComposition({
      type: "difference", radius: 0,
      children: [part("one", ball(-apart / 2, first), frame), part("other", ball(apart / 2, second), frame)],
    });
    return turned.count ? [{ apart, first, second, ...turned }] : [];
  })), []);
});

test("no face lies turned over along a thin rim, alone or where a third body is laid over its end", () => {
  // A ball less another one leaves rims of 17 and 29 degrees.
  assert.deepEqual(([[3, 0.8, 0.8], [3, 2, 0.8], [5, 0.8, 2]] as const).flatMap(([apart, first, second]) => {
    const one: ILoftSolid = ball(-apart / 2, first);
    const rim: ILoftComposition = {
      type: "difference", radius: 0, children: [part("one", one), part("other", ball(apart / 2, second))],
    };
    // The rim is a circle on x = 0 with a radius just below 10.
    const third: ILoftFrame = { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [apart / 2 - 3, 13, 5] };
    return [rim, { type: "union", radius: 0, children: [rim, part("third", one, third)] } as ILoftComposition].flatMap((tree, k) => {
      const { turned }: ILoftMesh = contourLoftComposition(tree);
      return turned.count ? [{ apart, first, second, bodies: k + 2, ...turned }] : [];
    });
  }), []);
});

/** An upright body of elliptic sections, half as high as `high` tells. */
const bulbSketch = (detail: number, high: number, wide: number, deep: number): Assembly.ISketch => ({
  detail, start: [0, -high, 0], end: [0, high, 0],
  rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
    const [level, turn]: [number, number] = [i * Math.PI / 8, j * Math.PI / 8];
    return [wide * sinBinary64(level) * cosBinary64(turn), -high * cosBinary64(level), deep * sinBinary64(level) * sinBinary64(turn)];
  })),
});
const bulb = (detail: number, high: number, wide: number, deep: number): ILoftSolid =>
  prepareLoftSolid(bulbSketch(detail, high, wide, deep));
const ROD: ILoftSolid = bulb(0.8, 12, 6, 6);
const PLATE: ILoftSolid = bulb(0.4, 4, 3, 1.2);
const GRAIN: ILoftSolid = bulb(0.36, 1, 1, 1);
const standAt = (x: number, y: number, z: number): ILoftFrame => ({ axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [x, y, z] });

test("a translated narrow join keeps local edges and reflected charts on both sides", () => {
  const radius = 10;
  const apart = 9.8;
  const sketch = bulbSketch(1.5, radius, radius, radius);
  const extent = (y: number, z: number): number[] => {
    const mesh = Assembly.mesh({
      type: "union", radius: 0.2, children: [
        { type: "part", name: "a", sketch, places: [standAt(apart, y, z)] },
        { type: "part", name: "b", sketch, places: [{ axes: REFLECTED.axes, origin: [-apart, y, z] }] },
      ],
    }, { point: [0, 0, 0], normal: [1, 0, 0] });
    const { positions, normals, partners, charts, owners, indices } = mesh;
    assert.equal(mesh.turned.count, 0);
    const reach = [0, 0, 0];
    for (let id = 0; id < owners.length; ++id) {
      const other = partners![id]!;
      assert.equal(partners![other], id);
      assert.notEqual(owners[id], owners[other]);
      assert.equal(charts[2 * id], charts[2 * other]);
      assert.equal(charts[2 * id + 1], charts[2 * other + 1]);
      for (let k = 0; k < 3; ++k) {
        const sign = k === 0 ? -1 : 1;
        const value = positions[3 * id + k]!;
        assert.equal(positions[3 * other + k], sign * value);
        assert.equal(normals[3 * other + k], sign * normals[3 * id + k]!);
        reach[k] = Math.max(reach[k]!, Math.abs(value - [0, y, z][k]!));
      }
      // Even at the narrow bridge each vertex lies on one of the
      // spheres to within one drawing cell, including the round.
      const r = hypotBinary64(Math.abs(positions[3 * id]!) - apart,
        positions[3 * id + 1]! - y, positions[3 * id + 2]! - z);
      assert.ok(Math.abs(r - radius) < sketch.detail);
    }
    // A side joins adjacent octree cells, at most four details each.
    const limit = 8 * Math.sqrt(3) * sketch.detail;
    for (let i = 0; i < indices.length; ++i) {
      const a = 3 * indices[i]!;
      const b = 3 * indices[i - i % 3 + (i + 1) % 3]!;
      assert.ok(hypotBinary64(positions[a]! - positions[b]!,
        positions[a + 1]! - positions[b + 1]!, positions[a + 2]! - positions[b + 2]!) <= limit);
    }
    return reach;
  };
  const base = extent(0, 0);
  const moved = extent(128, -64);
  // The three extrema are away from the join. A direct landing
  // resolves the sphere to one tenth of a cell on both grids.
  for (const [k, size] of base.entries())
    assert.ok(Math.abs(size - moved[k]!) < 0.2 * sketch.detail);
});

/**
 * Turned faces of a body on eight grids. A far grain is the finest and ends the box, so it alone sets the
 * grid: a step moves that by an eighth of a cell.
 */
const turnedOnGrids = (...bodies: ILoftComposition[]): { readonly k: number; readonly count: number }[] =>
  Array.from({ length: 8 }, (_, k) => {
    const far: number = 14 + k * 0.36 / 4;
    const { turned } = contourLoftComposition({ type: "union", radius: 0, children: [...bodies, part("grain", GRAIN, standAt(far, far, far))] });
    return { k, ...turned };
  }).filter(({ count }) => count > 0);

test("a sharp plate leaves a rod without a turned face on either side of the crease", () => {
  assert.deepEqual([5.4, 5.8].flatMap((lift) => {
    const children = [part("rod", ROD), part("plate", PLATE, standAt(0, 0, lift))];
    return [turnedOnGrids(...children), turnedOnGrids({ type: "union", radius: 0, children })]
      .flatMap((failures, depth) => failures.map((failure) => ({ lift, depth, ...failure })));
  }), []);
});

test("a round narrower than the cells leaves no face turned over where a plate leaves a rod", () => {
  assert.deepEqual(turnedOnGrids({
    type: "union", radius: 0.2, children: [part("rod", ROD), part("plate", PLATE, standAt(0, 0, 5.4))],
  }), []);
});

test("an edge that is cut through the join of two rods turns no face over", () => {
  assert.deepEqual(turnedOnGrids({
    type: "difference", radius: 0, children: [
      { type: "union", radius: 2, children: [part("rod", ROD), part("beside", ROD, standAt(8, 0, 0))] },
      part("plate", PLATE, standAt(4, 0, 4.5)),
    ],
  }), []);
});

test("an edge that fades out in the middle of one skin turns no face over and stays sharp until then", () => {
  // An upright post, round but for one corner that stands out by 5 at its foot and by nothing at its head.
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 9 }, (_, i) =>
    Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = 10 + (j ? 0 : 5 * (1 - i / 8));
      return [wide * cosBinary64(j * Math.PI / 8), 3 * i - 12, wide * sinBinary64(j * Math.PI / 8)];
    }));
  const solid: ILoftSolid = prepareLoftSolid({ detail: 0.8, rows, corners: [0], start: [0, -16, 0], end: [0, 16, 0] });
  const mesh: ILoftMesh = contourLoftComposition(part("post", solid));
  assert.deepEqual(mesh.turned, { count: 0, at: null });
  // Beside every place on the lower edge a vertex stands out as far, but for what the edge falls within one cell.
  for (let i: number = 0; i < solid.charts.length; i += 2) {
    const [station, phase] = [solid.charts[i]!, solid.charts[i + 1]!];
    if (phase !== 0 || station < 1 || station > 3) continue;
    const [x, y] = [solid.positions[3 * i / 2]!, solid.positions[3 * i / 2 + 1]!];
    let far: number = 0;
    for (let v: number = 0; v < mesh.positions.length; v += 3)
      if (Math.abs(mesh.positions[v + 1]! - y) < 0.8) far = Math.max(far, mesh.positions[v]!);
    assert.ok(far > x - 0.3, `the edge reaches ${far} instead of ${x} at the height ${y}`);
  }
});

/**
 * Triangles that face against every exact ball of radius 10 whose skin they span, by their
 * corners and those of the faces beside them. A ball that is taken away shows its inside.
 */
function listOpposed(
  { positions: p, normals: n, indices }: ILoftMesh, type: "union" | "difference", centres: readonly AutoMovieVector3Tuple[],
): string[] {
  const opposed: string[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const o: number = 3 * indices[i + k]!;
      return [p[o]!, p[o + 1]!, p[o + 2]!];
    }) as [number[], number[], number[]];
    const [u, v] = [b, c].map((q) => q.map((x, k) => x - a[k]!)) as [number[], number[]];
    const normal: number[] = [0, 1, 2].map((k) =>
      u[(k + 1) % 3]! * v[(k + 2) % 3]! - u[(k + 2) % 3]! * v[(k + 1) % 3]!);
    const middle: number[] = a.map((x, k) => (x + b[k]! + c[k]!) / 3);
    const skins = centres.map((centre, k) => {
      const out: number[] = middle.map((x, axis) => x - centre[axis]!);
      return {
        away: Math.abs(hypotBinary64(out[0]!, out[1]!, out[2]!) - 10),
        facing: out.reduce((sum, x, axis) => sum + x * normal[axis]!, 0) * (type === "difference" && k > 0 ? -1 : 1),
      };
    });
    // Next to a crease a triangle may lie on either skin, as far from it as from the nearest one.
    const near: number = Math.min(...skins.map(({ away }) => away)) +
      Math.max(hypotBinary64(u[0]!, u[1]!, u[2]!), hypotBinary64(v[0]!, v[1]!, v[2]!)) / 2;
    if (skins.every(({ away, facing }) => away > near || facing <= 0)) {
      const own: number[] = [0, 1, 2].map((k) => indices[i + k]!);
      opposed.push(`${own.map(tell).join(", ")}, beside ${own.map((from, k) => tell(across(own[(k + 1) % 3]!, from))).join(", ")}`);
    }
  }
  return opposed;

  /** The corner behind the side of a face, seen from the face beside it. */
  function across(from: number, to: number): number {
    for (let i: number = 0; i < indices.length; ++i) {
      const face: number = i - i % 3;
      if (indices[i] === from && indices[face + (i + 1) % 3] === to) return indices[face + (i + 2) % 3]!;
    }
    return from;
  }
  function tell(id: number): string {
    const [at, normal] = [p, n].map((values) =>
      [0, 1, 2].map((k) => values[3 * id + k]!.toFixed(3)).join(" "));
    return `${id}: ${at} facing ${normal}`;
  }
}
