import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { signedSolidAngleTriangle } from "../fast-winding/signedSolidAngleTriangle";
import { createSignedMeshQuery } from "../mesh-signed-query/createSignedMeshQuery";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolid } from "./ILoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
import { findFinestLoftDetail } from "./findFinestLoftDetail";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { measureLoftRoom } from "./measureLoftRoom";
import { placeBeyondLoft } from "./placeBeyondLoft";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftComposition } from "./readLoftComposition";
import { reflectLoftFrame } from "./reflectLoftFrame";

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

test("a nested composition is walked once before it is read, and what a node knows already stays", (): void => {
  const places: readonly number[] = [-12, 0, 12];
  const solids: readonly ILoftSolid[] = places.map((x) => ball(x, 3));
  const walks: number[] = [];
  const nest = (known: boolean): ILoftComposition => {
    const [one, two, three] = solids.map((solid, i): ILoftComposition =>
      ({ ...part(`${i}`, solid), ...(known && { middle: placeBeyondLoft(solid) }) })) as [ILoftComposition, ILoftComposition, ILoftComposition];
    const union = (children: readonly ILoftComposition[]): ILoftComposition => {
      const at: number = walks.push(0) - 1;
      const tree: ILoftComposition = { type: "union", radius: 2, children };
      return { type: "union", radius: 2, ...(known && { room: measureLoftRoom(tree) }), get children() { ++walks[at]!; return children; } };
    };
    return union([one, union([two, three])]);
  };
  const mesh: ILoftMesh = contourLoftComposition(nest(false));
  assert.deepEqual(walks, [1, 1]);
  assert.equal(mesh.turned.count, 0);
  assert.deepEqual(contourLoftComposition(nest(true)), mesh);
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
const CROSSINGS = [9, 13, 17].flatMap((apart) => {
  const spheres = new Map<number, ILoftSolid>();
  const sphere = (x: number, detail: number): ILoftSolid => {
    const key = Math.sign(x) * detail;
    const known = spheres.get(key);
    if (known) return known;
    const solid = ball(x, detail);
    spheres.set(key, solid);
    return solid;
  };
  return ([[0.8, 0.8], [3, 0.8], [0.8, 3]] as const).flatMap(([first, second]) => {
    const one = sphere(-apart / 2, first);
    const other = sphere(apart / 2, second);
    return (["union", "difference"] as const).map((type) => ({
      name: `${type} ${apart} ${first}/${second}`, type, apart, one,
      pair: [part("one", one), part("other", other)],
      centres: [[-apart / 2, 0, 0], [apart / 2, 0, 0]] as AutoMovieVector3Tuple[],
    }));
  });
});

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
const bulbSketch = (detail: number, high: number, wide: number, deep: number): AutoMovieGeometryLoftAssembly.ISketch => ({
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
    const mesh = AutoMovieGeometryLoftAssembly.mesh({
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

/** A distant grain alone would also have a closed skin and no turned triangles. */
function checkGrid(mesh: ILoftMesh, primary: string, inside: AutoMovieVector3Tuple): void {
  const { positions, indices, owners, parts } = mesh;
  assert.ok(indices.some((id) => parts[owners[id]!] === primary), primary);
  assert.equal(countDoubled(mesh), 0);
  // Sum oriented solid angles from the actual triangles, independently of the
  // loft field, its vertex normals and the reported count of turned faces.
  const rays = new Float64Array(positions.length);
  const turns = ([x, y, z]: AutoMovieVector3Tuple): number => {
    for (let i = 0; i < positions.length; i += 3) {
      const a = positions[i]! - x;
      const b = positions[i + 1]! - y;
      const c = positions[i + 2]! - z;
      const length = Math.hypot(a, b, c);
      rays[i] = a / length;
      rays[i + 1] = b / length;
      rays[i + 2] = c / length;
    }
    let angle = 0;
    for (let i = 0; i < indices.length; i += 3)
      angle += signedSolidAngleTriangle(rays, 3 * indices[i]!, 3 * indices[i + 1]!, 3 * indices[i + 2]!);
    return angle / (4 * Math.PI);
  };
  assert.equal(Math.round(turns(inside)), 1);
  assert.ok(Math.abs(turns([0, 0, -16])) < 0.5);
}

/**
 * Turned faces of a body on eight grids. A far grain is the finest and ends the box, so it alone sets the
 * grid: a step moves that by an eighth of a cell.
 */
const turnedOnGrids = (...bodies: ILoftComposition[]): { readonly k: number; readonly count: number }[] =>
  Array.from({ length: 8 }, (_, k) => {
    const far: number = 14 + k * 0.36 / 4;
    const mesh = contourLoftComposition({ type: "union", radius: 0, children: [...bodies, part("grain", GRAIN, standAt(far, far, far))] });
    checkGrid(mesh, "rod", [0, 0, 0]);
    return { k, ...mesh.turned };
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

/** A rod through the middle of a thick plate, both of the finest cells, which so set the grid. */
const CELL: number = 0.4;
const THROUGH: ILoftSolid = bulb(CELL, 8, 3, 3);
const THICK: ILoftSolid = bulb(CELL, 3, 6, 6);
const COARSE_GRAIN: ILoftSolid = bulb(CELL, 1, 1, 1);

for (const type of ["union", "difference"] as const)
  test.each([0, 1, 1.14, 2, 2.86, 3.5])(`a ${type} of a rod and a plate turns no face over with a round of %s cells`, (cells) => {
    assert.deepEqual(Array.from({ length: 8 }, (_, k) => {
      // The far grain ends the box, so a step moves the grid by an eighth of a cell.
      const far: number = 14 + k * CELL / 4;
      const mesh = contourLoftComposition({
        type: "union", radius: 0, children: [
          { type, radius: cells * CELL, children: [part("plate", THICK), part("rod", THROUGH)] },
          part("grain", COARSE_GRAIN, standAt(far, far, far)),
        ],
      });
      checkGrid(mesh, "plate", [4.5, 0, 0]);
      return { cells, k, ...mesh.turned };
    }).filter(({ count }) => count > 0), []);
  });

/** Widths of a round in cells, from none to one that its cells resolve. */
const ROUNDS: readonly number[] = [0, 1, 2, 3.5];

for (const cut of ROUNDS)
  test.each(ROUNDS)(`a cut with a round of ${cut} cells across a seam of %s cells turns no face over`, (seam) => {
    // The two bodies meet at an angle in a seam, and a third is taken away where the seam runs.
    const slant = (angle: number, x: number): ILoftFrame => {
      const [c, s] = [cosBinary64(angle), sinBinary64(angle)];
      return { axes: [[c, s, 0], [-s, c, 0], [0, 0, 1]], origin: [x, 0, 0] };
    };
    assert.deepEqual([0.35, 0.9].flatMap((angle) => [0, 3, 6].flatMap((k) => {
      const far: number = 14 + k * CELL / 4;
      const mesh = contourLoftComposition({
        type: "union", radius: 0, children: [
          { type: "difference", radius: cut * CELL, children: [
            { type: "union", radius: seam * CELL, children: [part("one", THROUGH, slant(angle, 0)), part("other", THROUGH, slant(-angle, 0))] },
            part("cutter", THROUGH, standAt(0, 1, 4.3)),
          ] },
          part("grain", COARSE_GRAIN, standAt(far, far, far)),
        ],
      });
      checkGrid(mesh, "one", [0, 0, -1]);
      return mesh.turned.count ? [{ seam, angle, k, ...mesh.turned }] : [];
    })), []);
  });

/** The k-th number of an even spread over 0 to 1 of the i-th draw: multiples of the roots of primes. */
const spreadAt = (i: number, k: number): number => {
  const step: number = (i + 1) * Math.sqrt([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37][k % 12]!) * (1 + Math.floor(k / 12));
  return step - Math.floor(step);
};

/** Three bodies in a drawn attitude, joined or cut one after the other with drawn rounds. */
const drawThree = (i: number): { readonly told: string; readonly tree: ILoftComposition } => {
  const place = (k: number): ILoftFrame => {
    const [u, v]: [number, number] = [2 * Math.PI * spreadAt(i, k), Math.PI * spreadAt(i, k + 1)];
    const [cu, su, cv, sv] = [cosBinary64(u), sinBinary64(u), cosBinary64(v), sinBinary64(v)] as const;
    const at = (n: number): number => 7 * (spreadAt(i, k + 2 + n) - 0.5);
    return { axes: [[cu, su, 0], [-su * cv, cu * cv, sv], [su * sv, -cu * sv, cv]], origin: [at(0), at(1), at(2)] };
  };
  const pick = <T>(k: number, of: readonly T[]): T => of[Math.floor(spreadAt(i, k) * of.length)]!;
  const [first, second] = [pick(15, ["union", "difference"] as const), pick(16, ["union", "difference"] as const)];
  const [near, wide]: [number, number] = [pick(17, ROUNDS), pick(18, ROUNDS)];
  return {
    told: `${i}: ${first} ${near}, ${second} ${wide}`,
    tree: { type: second, radius: wide * CELL, children: [
      { type: first, radius: near * CELL, children: [part("one", pick(19, [THROUGH, THICK]), place(0)), part("two", pick(20, [THROUGH, THICK]), place(5))] },
      part("three", pick(21, [THROUGH, THICK]), place(10)),
    ] },
  };
};

/** What a failure tells of every turned face: its sides in cells, how its corners face it, and how far each body lies from its middle. */
const tellFaces = (tree: ILoftComposition, { positions, normals, indices }: ILoftMesh): string[] => {
  const at = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const dot = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const bodies: ILoftComposition.IPart[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type === "part") bodies.push(node);
    else node.children.forEach(visit);
  })(tree);
  const told = (values: readonly number[]): string => values.map((v) => v.toFixed(2)).join(" ");
  return Array.from({ length: indices.length / 3 }, (_, f) => [...indices.slice(3 * f, 3 * f + 3)]).flatMap((ids) => {
    const [a, b, c] = ids.map((id) => at(positions, id)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    const [u, v]: number[][] = [b.map((n, k) => n - a[k]!), c.map((n, k) => n - a[k]!)];
    const area: AutoMovieVector3Tuple = [u![1]! * v![2]! - u![2]! * v![1]!, u![2]! * v![0]! - u![0]! * v![2]!, u![0]! * v![1]! - u![1]! * v![0]!];
    const size: number = hypotBinary64(...area);
    const facing: number[] = ids.map((id) => dot(area, at(normals, id)) / size);
    if (facing[0]! + facing[1]! + facing[2]! > 0) return [];
    const off = (p: AutoMovieVector3Tuple): string => told([tree, ...bodies].map((body) => (readLoftComposition(body, ...p)?.distance ?? Infinity) / CELL));
    const real: AutoMovieVector3Tuple[] = ids.map((id) => {
      const sum: AutoMovieVector3Tuple = [0, 0, 0];
      for (const { weight, reading: { normal } } of readLoftComposition(tree, ...at(positions, id))!.parts) normal.forEach((n, k) => sum[k]! += weight * n);
      return sum;
    });
    return [`${ids.join()} sides ${told([[a, b], [b, c], [c, a]].map(([p, q]) => hypotBinary64(p![0] - q![0], p![1] - q![1], p![2] - q![2]) / CELL))}`
      + ` facing ${told(facing)} by the surface ${told(real.map((n) => dot(area, n) / size))}`
      + ` off ${[a, b, c, a.map((n, k) => (n + b[k]! + c[k]!) / 3) as AutoMovieVector3Tuple].map(off).join(" | ")}`];
  });
};

/** Draws of 480 in which a wall thins out below a cell and no place of one vertex ends the fold there. */
const THIN: readonly number[] = [57, 70, 114, 123, 150, 159, 190, 193, 201, 210, 237, 269];

type Splinter = ReturnType<typeof drawThree> & { mesh: ILoftMesh };
let splinter: Splinter | undefined;
function drawSplinter(): Splinter {
  if (splinter) return splinter;
  const draw = drawThree(57);
  splinter = { ...draw, mesh: contourLoftComposition(draw.tree) };
  return splinter;
}

for (const symmetric of [false, true])
  test(`a wall that thins out below a cell turns no face over${symmetric ? ", nor does its reflection" : ""}`, () => {
    assert.deepEqual(THIN.flatMap((i) => {
      const { told, tree: one } = !symmetric && i === 57 ? drawSplinter() : drawThree(i);
      const reflect = (node: ILoftComposition): ILoftComposition => node.type === "part"
        ? { ...node, frame: reflectLoftFrame(node.frame) }
        : { ...node, children: node.children.map(reflect) };
      const tree: ILoftComposition = symmetric ? { type: "union", radius: 0, children: [one, reflect(one)] } : one;
      const mesh: ILoftMesh = !symmetric && i === 57 ? drawSplinter().mesh : contourLoftComposition(tree, symmetric);
      const { positions, normals, indices, partners, owners, charts, turned } = mesh;
      // A vertex that leaves takes all that is written of it, and its partner with it.
      assert.deepEqual([normals.length, 3 * owners.length, 1.5 * charts.length], [positions.length, positions.length, positions.length]);
      assert.equal(new Set(indices).size, owners.length);
      partners?.forEach((other, id) => assert.deepEqual(
        [...positions.slice(3 * other, 3 * other + 3)], [0 - positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!],
      ));
      const doubled: number = countDoubled(mesh);
      // The middle of every face stays within a cell of the surface.
      const off: number = Math.max(...Array.from({ length: indices.length / 3 }, (_, f) => {
        const [x, y, z] = [0, 1, 2].map((a) => [0, 1, 2].reduce((sum, k) => sum + positions[3 * indices[3 * f + k]! + a]! / 3, 0)) as AutoMovieVector3Tuple;
        return Math.abs(readLoftComposition(tree, x, y, z)!.distance) / CELL;
      }));
      return doubled || turned.count || off > 1 ? [`${told} doubled ${doubled} off ${off.toFixed(2)}`, ...tellFaces(tree, mesh)] : [];
    }), []);
  });

test("a coarse skin that rises above its triangles stays whole at the end of a grid of far finer cells", () => {
  // The grid is a power of two wide in cells of the finest part. With this grain it just holds the coarse body.
  // Its sketches have no point where it reaches farthest, so its skin rises above the triangles there.
  const drum: ILoftSolid = prepareLoftSolid({
    detail: 6, start: [0, -4, 0], end: [0, 4, 0],
    rows: [-3, 0, 3].map((y) => Array.from({ length: 8 }, (_, j): AutoMovieVector3Tuple => {
      const turn: number = (j + 0.5) * Math.PI / 4;
      return [10 * cosBinary64(turn), y, 10 * sinBinary64(turn)];
    })),
  });
  const told: string[] = ([["drum", drum, standAt(0, 4, 0)], ["ball", ball(0, 6), standAt(9.99, 0, 0)]] as const).flatMap(([name, body, at]) => [8, 9, 10].flatMap((octave) => {
    const { bounds, rise } = body;
    const long: number = Math.max(bounds[3]! - bounds[0]!, bounds[4]! - bounds[1]!, bounds[5]! - bounds[2]!);
    const cell: number = long / (2 ** octave - 2.001);
    const mesh: ILoftMesh = contourLoftComposition({
      type: "union", radius: 0, children: [part("body", body), part("grain", bulb(cell, 4 * cell, 4 * cell, 4 * cell), at)],
    });
    const doubled: number = countDoubled(mesh);
    return doubled || mesh.turned.count ? [`${name} ${octave} rise ${(rise / cell).toFixed(2)} cells, doubled ${doubled}, turned ${mesh.turned.count}`, ...tellFaces({ type: "union", radius: 0, children: [part("body", body)] }, mesh)] : [];
  }));
  assert.deepEqual(told, []);
});

/** A drawn pair of bodies, and in place of the third one a body of far finer cells that sits on the first. */
const drawFine = (i: number): { readonly told: string; readonly tree: ILoftComposition } => {
  const { told, tree } = drawThree(i) as { readonly told: string; readonly tree: ILoftComposition.IBlend };
  const [pair, third] = tree.children as [ILoftComposition.IBlend, ILoftComposition.IPart];
  const first = pair.children[0] as ILoftComposition.IPart;
  const share: number = [1 / 3, 1 / 8, 1 / 20][i % 3]!;
  const [u, v]: [number, number] = [2 * Math.PI * spreadAt(i, 22), Math.PI * spreadAt(i, 23)];
  const [high, wide]: [number, number] = first.solid === THROUGH ? [8, 3] : [3, 6];
  const origin = leaveLoftFrame(
    first.frame, wide * sinBinary64(v) * cosBinary64(u), high * cosBinary64(v), wide * sinBinary64(v) * sinBinary64(u),
  );
  const fine: ILoftComposition.IPart = part("fine", bulb(CELL * share, 3 * share, 2 * share, share), { axes: third.frame!.axes, origin });
  return { told: `${told}, share ${share.toFixed(3)}`, tree: { ...tree, radius: tree.radius * share, children: [pair, fine] } };
};

test("a fine body that enters a coarse cell between its edges, or lets it shrink, turns no face over", () => {
  // Of 120 draws these four had turned faces. In the last three a coarse cell hid the fine skin inside of it.
  // In the first one cells far below the detail of the pair took the steps at the end of a filled gap for folds.
  assert.deepEqual([25, 46, 80, 101].flatMap((i) => {
    const { told, tree } = drawFine(i);
    const mesh: ILoftMesh = contourLoftComposition(tree);
    const doubled: number = countDoubled(mesh);
    return doubled || mesh.turned.count ? [`${told} doubled ${doubled}`, ...tellFaces(tree, mesh)] : [];
  }), []);
});

test("a splinter that a step of the grid brings and takes gets no face, and the mesh tells it", () => {
  const { tree, mesh: { crumbs, turned } } = drawSplinter();
  assert.deepEqual([crumbs.count, turned.count], [1, 0]);
  assert.ok(Math.abs(readLoftComposition(tree, ...crumbs.at!)!.distance) < CELL / 10);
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

test("symmetric twin lookup indexes parts by solid identity instead of scanning all parts", () => {
  const baseSolid: ILoftSolid = ball(8, 3);
  const measureProbeReads = (distinctSolids: number): { reads: number; mesh: ILoftMesh } => {
    const solids: ILoftSolid[] = Array.from({ length: distinctSolids }, (_, k) =>
      k === 0 ? baseSolid : { ...baseSolid },
    );
    const makePart = (name: string, solid: ILoftSolid, x: number, reflected: boolean): { part: ILoftComposition.IPart; reads: () => number } => {
      let count: number = 0;
      const frame: ILoftFrame = reflected
        ? { axes: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [-x, 0, 0] }
        : { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [x, 0, 0] };
      const middle = placeBeyondLoft(solid);
      const p: ILoftComposition.IPart = {
        type: "part",
        name,
        frame,
        root: 0,
        middle,
        get solid(): ILoftSolid {
          ++count;
          return solid;
        },
      };
      return { part: p, reads: () => count };
    };
    // Place all reflected copies first (indices 0..N-1) and positive copies second (indices N..2N-1),
    // keeping every extra solid within the fixed x range [48, 288] so the octree root box is identical.
    const posOf = (k: number): number =>
      k === 0 ? 8 : k === distinctSolids - 1 ? 288 : 48 + (200 * k) / distinctSolids;
    const reflectedEntries = solids.map((s, k) => makePart(`p${k}.r`, s, posOf(k), true));
    const positiveEntries = solids.map((s, k) => makePart(`p${k}`, s, posOf(k), false));
    const entries = [...reflectedEntries, ...positiveEntries];
    const mesh: ILoftMesh = contourLoftComposition(
      { type: "union", radius: 0, children: entries.map((e) => e.part) },
      true,
    );
    return { reads: reflectedEntries[distinctSolids - 1]!.reads(), mesh };
  };
  const small = measureProbeReads(8);
  const large = measureProbeReads(24);
  assert.ok(small.mesh.positions.length > 0);
  // Every reflected vertex of pair 0 (index 8 in small, 24 in large) must map to its twin at index 0.
  const half: number = small.mesh.owners.length / 2;
  assert.ok(small.mesh.owners.slice(0, half).includes(8));
  assert.ok(small.mesh.owners.slice(half).includes(0));
  // With solid-identity bucketing, reads on the last far reflected part stay constant (delta === 0)
  // as distinct solids triple from 8 to 24. The old O(P^2) findIndex scanned it for every other part
  // (+32 reads between N=8 and N=24).
  assert.equal(
    large.reads,
    small.reads,
    `expected constant solid reads on far part across N=8 (${small.reads}) and N=24 (${large.reads})`,
  );
});

test("symmetric twin lookup preserves distinct solid identity when midline and paired parts share identical frames", () => {
  const ballAt = (
    cx: number,
    cy: number,
    radius: number,
    detail: number,
  ): ILoftSolid =>
    prepareLoftSolid({
      detail,
      rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
        const level: number = (Math.PI * i) / 8;
        const wide: number = radius * sinBinary64(level);
        return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
          const turn: number = (Math.PI * j) / 8;
          return [
            cx + wide * cosBinary64(turn),
            cy - radius * cosBinary64(level),
            wide * sinBinary64(turn),
          ];
        });
      }),
      start: [cx, cy - radius, 0],
      end: [cx, cy + radius, 0],
    });
  // Distinct solids all sharing only `frame = null` and `frame = REFLECTED`:
  // midline `trunk` and `head` must reflect onto themselves, while `arm` and `hip`
  // must reflect onto their own same-solid twins without collapsing across solids.
  const trunkSolid: ILoftSolid = ballAt(0, 0, 7, 3);
  const headSolid: ILoftSolid = ballAt(0, 14, 5, 3);
  const armSolid: ILoftSolid = ballAt(11, 4, 4, 3);
  const hipSolid: ILoftSolid = ballAt(11, -10, 4, 3);
  const tree: ILoftComposition = {
    type: "union",
    radius: 0,
    children: [
      part("arm.right", armSolid, REFLECTED),
      part("hip.right", hipSolid, REFLECTED),
      part("trunk", trunkSolid, null),
      part("head", headSolid, null),
      part("arm.left", armSolid, null),
      part("hip.left", hipSolid, null),
    ],
  };
  const mesh: ILoftMesh = contourLoftComposition(tree, true);
  const half: number = mesh.owners.length / 2;
  assert.ok(half > 0);
  const expectedTwin: Readonly<Record<string, string>> = {
    trunk: "trunk",
    head: "head",
    "arm.left": "arm.right",
    "hip.left": "hip.right",
  };
  const seenPositive: Set<string> = new Set();
  const seenReflected: Set<string> = new Set();
  for (let v: number = 0; v < half; ++v) {
    const posName: string = mesh.parts[mesh.owners[v]!]!;
    const refName: string = mesh.parts[mesh.owners[half + v]!]!;
    seenPositive.add(posName);
    seenReflected.add(refName);
    assert.equal(
      refName,
      expectedTwin[posName],
      `vertex ${v} (${posName}) reflected onto ${refName} instead of ${expectedTwin[posName]}`,
    );
  }
  assert.deepEqual([...seenPositive].sort(), ["arm.left", "head", "hip.left", "trunk"]);
  assert.deepEqual([...seenReflected].sort(), ["arm.right", "head", "hip.right", "trunk"]);
});

test("rejects non-representable infinite grid extents immediately instead of looping in octave computation", () => {
  const base: ILoftSolid = ball(0, 0.01);
  const hugeSolid: ILoftSolid = {
    ...base,
    detail: 0.01,
    bounds: Float64Array.from([-1e308, -1e308, -1e308, 1e308, 1e308, 1e308]),
    nodes: Int32Array.from([0, -1]),
  };
  assert.throws(
    () => contourLoftComposition({ type: "part", name: "huge", solid: hugeSolid, frame: null, root: 0, middle: { x: 0, y: 0, z: 0, turns: 0 } }),
    RangeError,
  );
  // Positive control: ordinary finite solid contours cleanly.
  const finiteMesh: ILoftMesh = contourLoftComposition(part("finite", ball(0, 3)));
  assert.ok(finiteMesh.positions.length > 0);
});

test("findFinest stops at the grid unit without overlooking a hidden finer skin", () => {
  const fine = part("fine", ball(0, 0.5));
  let visits = 0;
  const tail: ILoftComposition = {
    type: "union", radius: 0,
    get children(): readonly ILoftComposition[] {
      ++visits;
      return [fine];
    },
  };
  const tree: ILoftComposition = {
    type: "union", radius: 0, children: [part("coarse", ball(0, 2)), fine, tail],
  };
  const finest = (side: number, known: number): number =>
    findFinestLoftDetail(tree, 10, 0, 0, side, Math.sqrt(3) * side / 2, known, 0.5, 1);
  assert.equal(finest(2, 2), 0.5);
  assert.equal(finest(2, 0.5), 0.5);
  assert.equal(finest(0.5, 2), 2);
  assert.equal(visits, 0);
});

test("findFinest skips unbounded root-0 retry when a coarse cell center lies deep inside a finer part", () => {
  // Fine outer ball (radius 10, detail 0.6) with a coarse cutter ball (radius 10, detail 2.5) at x = 6.
  // Cells along the coarse cut wall inside the fine ball sit deeper than half-diagonal inside the fine ball
  // yet within its pruned spread; findFinest must skip the unbounded root-0 retry on the fine ball.
  const fineBase: ILoftSolid = ball(0, 0.6);
  const coarseCut: ILoftSolid = ball(6, 2.5);
  let fineNodeReads: number = 0;
  const countedFine: ILoftSolid = {
    ...fineBase,
    nodes: new Proxy(fineBase.nodes, {
      get(target, key, receiver): unknown {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++fineNodeReads;
        return Reflect.get(target, key, receiver);
      },
    }),
  };
  const tree = (fine: ILoftSolid): ILoftComposition => ({
    type: "difference",
    radius: 0,
    children: [part("fine", fine), part("coarse", coarseCut)],
  });
  const mesh: ILoftMesh = contourLoftComposition(tree(countedFine));
  assert.ok(mesh.positions.length > 0);
  // Count BVH node reads on the fine solid; also verify exact equality with unproxied solid.
  const plain: ILoftMesh = contourLoftComposition(tree(fineBase));
  assert.deepEqual(mesh, plain);
  // Pre-fix baseline with unbounded root-0 retry in findFinest was 995,894 node reads;
  // skipping deep-inside root-0 retries drops it to 980,558 (-15,336 node reads).
  assert.ok(
    fineNodeReads < 988_000,
    `expected < 988,000 fine node reads without root-0 retries in findFinest, got ${fineNodeReads}`,
  );
});

test("translated and small-scale boolean cuts stay manifold with valid winding after shared ring smoothing", () => {
  // Translated sharp difference cut at (+500, -250, +125) and small-scale rounded union cut.
  const baseA: ILoftSolid = bulb(0.8, 10, 6, 6);
  const baseB: ILoftSolid = bulb(0.8, 6, 4, 4);
  const tx: number = 500;
  const ty: number = -250;
  const tz: number = 125;
  const translatedCut: ILoftMesh = contourLoftComposition({
    type: "difference",
    radius: 0,
    children: [
      part("body", baseA, standAt(tx, ty, tz)),
      part("cutter", baseB, standAt(tx + 4, ty, tz + 2)),
    ],
  });
  assert.deepEqual(translatedCut.turned, { count: 0, at: null });
  assert.equal(countDoubled(translatedCut), 0);
  const translatedQuery = createSignedMeshQuery(
    {
      positions: [...translatedCut.positions],
      normals: null,
      uvs: null,
      indices: [...translatedCut.indices],
      skin: null,
    },
    { boundary: "closed" },
  );
  assert.ok(translatedQuery([tx - 3, ty, tz]).signedDistance < -0.5);
  assert.ok(translatedQuery([tx + 5, ty, tz + 2]).signedDistance > 0.2);

  // Small-scale rounded cut (cell = 0.05) exercises non-unit scale across all 3 smoothing passes and landing.
  const smallA: ILoftSolid = bulb(0.05, 0.5, 0.35, 0.35);
  const smallB: ILoftSolid = bulb(0.05, 0.3, 0.25, 0.25);
  const smallCut: ILoftMesh = contourLoftComposition({
    type: "difference",
    radius: 0.1,
    children: [
      part("outer", smallA, standAt(0, 0, 0)),
      part("notch", smallB, standAt(0.25, 0, 0.1)),
    ],
  });
  assert.deepEqual(smallCut.turned, { count: 0, at: null });
  assert.equal(countDoubled(smallCut), 0);
  const smallQuery = createSignedMeshQuery(
    {
      positions: [...smallCut.positions],
      normals: null,
      uvs: null,
      indices: [...smallCut.indices],
      skin: null,
    },
    { boundary: "closed" },
  );
  assert.ok(smallQuery([-0.15, 0, 0]).signedDistance < -0.05);
  assert.ok(smallQuery([0.35, 0, 0.1]).signedDistance > 0.02);
});

test("multi-detail blend and reflected midline contour stay closed, manifold, and skip dead coarse crossings (#8195, #8172)", () => {
  // Coarse symmetric midline torso (detail = 3) joined with a fine side feature (detail = 0.75)
  // so unit = 0.75 while torso cells stop at detail = 3 (size = 4 > 1) and reflected torso vertices
  // resolve charts via bounded local reach.
  const torso: ILoftSolid = ball(0, 3);
  const fineLeft: ILoftSolid = ball(11, 0.75);
  let torsoNodeReads: number = 0;
  const countedTorso: ILoftSolid = {
    ...torso,
    nodes: new Proxy(torso.nodes, {
      get(target, key): unknown {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++torsoNodeReads;
        return Reflect.get(target, key, target);
      },
    }),
  };
  const makeTree = (t: ILoftSolid): ILoftComposition => ({
    type: "union",
    radius: 1.5,
    children: [
      part("torso", t),
      part("fine.left", fineLeft),
      part("fine.right", fineLeft, REFLECTED),
    ],
  });
  const mesh: ILoftMesh = contourLoftComposition(makeTree(countedTorso), true);
  const plain: ILoftMesh = contourLoftComposition(makeTree(torso), true);
  assert.deepEqual(mesh, plain);
  assert.ok(mesh.positions.length > 0 && mesh.indices.length > 0);
  assert.deepEqual(mesh.turned, { count: 0, at: null });
  assert.equal(countDoubled(mesh), 0);
  assert.ok(torsoNodeReads > 0);
  const query = createSignedMeshQuery(
    {
      positions: [...mesh.positions],
      normals: null,
      uvs: null,
      indices: [...mesh.indices],
      skin: null,
    },
    { boundary: "closed" },
  );
  assert.ok(query([0, 0, 0]).signedDistance < -5);
  assert.ok(query([11, 0, 0]).signedDistance < -5);
  assert.ok(query([-11, 0, 0]).signedDistance < -5);
  assert.ok(query([25, 0, 0]).signedDistance > 3);
});

test("splices certified clear off-plane tube runs with m+n collars and preserves closed manifoldness, symmetry, and sublinear interior work", () => {
  const makeTube = (cx: number, halfLen: number, sketches: number): ILoftSolid => {
    const radius: number = 2.5;
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: sketches }, (_, i) => {
      const y: number = -halfLen + (2 * halfLen * i) / (sketches - 1);
      return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
        const a: number = (Math.PI * j) / 6;
        return [cx + radius * cosBinary64(a), y, radius * sinBinary64(a)];
      });
    });
    return prepareLoftSolid({
      detail: 1.0,
      rows,
      start: [cx, -halfLen - radius, 0],
      end: [cx, halfLen + radius, 0],
    });
  };
  const makeCap = ([x, y, z]: AutoMovieVector3Tuple): ILoftSolid => prepareLoftSolid({
    detail: 1.0,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = (Math.PI * i) / 8;
      const wide: number = 3.5 * sinBinary64(level);
      return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
        const a: number = (Math.PI * j) / 6;
        return [x + wide * cosBinary64(a), y - 3.5 * cosBinary64(level), z + wide * sinBinary64(a)];
      });
    }),
    start: [x, y - 3.5, z],
    end: [x, y + 3.5, z],
  });

  const runAssembly = (halfLen: number, sketches: number, symmetric: boolean): { mesh: ILoftMesh; coeffReads: number } => {
    const tube: ILoftSolid = makeTube(15, halfLen, sketches);
    let coeffReads: number = 0;
    const countedTube: ILoftSolid = {
      ...tube,
      triangleCoeffs: new Proxy(tube.triangleCoeffs!, {
        get(target, key): unknown {
          if (typeof key === "string" && Number(key) % 16 === 0) ++coeffReads;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const topCap: ILoftSolid = makeCap([15, halfLen + 1, 0]);
    const botCap: ILoftSolid = makeCap([15, -halfLen - 1, 0]);
    const rightHalf: ILoftComposition = {
      type: "union",
      radius: 1.5,
      children: [part("limb", countedTube), part("top", topCap), part("bot", botCap)],
    };
    const tree: ILoftComposition = symmetric
      ? {
          type: "union",
          radius: 1.5,
          children: [
            rightHalf,
            {
              type: "union",
              radius: 1.5,
              children: [
                part("limb.right", countedTube, REFLECTED),
                part("top.right", topCap, REFLECTED),
                part("bot.right", botCap, REFLECTED),
              ],
            },
          ],
        }
      : rightHalf;
    return { mesh: contourLoftComposition(tree, symmetric), coeffReads };
  };

  // Asymmetric growing clear length: L = 32 (halfLen = 16) vs L = 64 (halfLen = 32).
  const shortRun = runAssembly(16, 12, false);
  const longRun = runAssembly(32, 22, false);
  for (const { mesh } of [shortRun, longRun]) {
    assert.ok(mesh.positions.length > 0 && mesh.indices.length > 0);
    assert.deepEqual(mesh.turned, { count: 0, at: null });
    assert.deepEqual(mesh.crumbs, { count: 0, at: null });
    assert.equal(countDoubled(mesh), 0);
    const query = createSignedMeshQuery(
      { positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null },
      { boundary: "closed" },
    );
    assert.ok(query([15, 0, 0]).signedDistance < -2.2);
    assert.ok(query([18.5, 0, 0]).signedDistance > 0.8);
    assert.ok(Math.abs(query([17.5, 0, 0]).signedDistance) < 0.08);
  }
  // Doubling tube length with fixed joins must grow triangle projection work well below 2x.
  assert.ok(
    longRun.coeffReads < 1.65 * shortRun.coeffReads,
    `expected sublinear clear-run projection work: short=${shortRun.coeffReads}, long=${longRun.coeffReads}`,
  );
  assert.ok(longRun.mesh.contour !== undefined);
  assert.ok(longRun.mesh.contour.clearRunsFound >= 1);
  assert.ok(longRun.mesh.contour.clearRunsSpliced >= 1);
  assert.ok(longRun.mesh.contour.cellsSkipped > shortRun.mesh.contour!.cellsSkipped);
  assert.deepEqual(longRun.mesh.contour.restarts, []);

  // Symmetric paired off-plane tube run: closed, manifold, paired partners, zero turned faces.
  const symRun = runAssembly(20, 14, true);
  assert.deepEqual(symRun.mesh.turned, { count: 0, at: null });
  assert.deepEqual(symRun.mesh.crumbs, { count: 0, at: null });
  assert.ok(symRun.mesh.contour !== undefined);
  assert.deepEqual(symRun.mesh.contour.restarts, []);
  const symLongRun = runAssembly(32, 22, true);
  assert.ok(symLongRun.mesh.contour !== undefined);
  assert.ok(
    symLongRun.mesh.contour.clearRunsFound >= 1,
    JSON.stringify(symLongRun.mesh.contour),
  );
  // Either clear runs spliced cleanly (0 restarts) or an explicit restart reason was recorded.
  assert.ok(
    (symLongRun.mesh.contour.clearRunsSpliced >= 1 &&
      symLongRun.mesh.contour.cellsSkipped > 0 &&
      symLongRun.mesh.contour.restarts.length === 0) ||
      symLongRun.mesh.contour.restarts.length === 1,
    JSON.stringify(symLongRun.mesh.contour),
  );
  assert.equal(countDoubled(symRun.mesh), 0);
  assert.ok(symRun.mesh.partners !== null && symRun.mesh.partners.length === symRun.mesh.owners.length);
  const symQuery = createSignedMeshQuery(
    { positions: [...symRun.mesh.positions], normals: null, uvs: null, indices: [...symRun.mesh.indices], skin: null },
    { boundary: "closed" },
  );
  assert.ok(symQuery([15, 0, 0]).signedDistance < -2.2);
  assert.ok(symQuery([-15, 0, 0]).signedDistance < -2.2);
  assert.ok(symQuery([0, 0, 0]).signedDistance > 10);
});

test("conservative local blend refinement resolves narrow ear-like cuts without global retessellation, origin rephasing, cracks, or turned faces (#9083)", () => {
  // Mirrors HUMAN_SKIN_ASSEMBLY.ts:52-57:
  //   (head union_6.97 ear) difference_0.40 (earHollow difference_0 ear)
  // alongside a remote coarse body to prove zero `.31 * solidUnit` grid rephasing.
  const headSolid: ILoftSolid = bulb(1.4, 14, 12, 12);
  const headFine: ILoftSolid = bulb(0.4, 14, 12, 12);
  const earCoarse: ILoftSolid = bulb(0.75, 7, 4, 6);
  const earFine: ILoftSolid = bulb(0.4, 7, 4, 6);
  const hollowSolid: ILoftSolid = bulb(1.9, 5, 4.5, 4.5);
  const hollowFine: ILoftSolid = bulb(0.4, 5, 4.5, 4.5);
  const remoteSolid: ILoftSolid = bulb(1.4, 4, 4, 4);

  // Ear protrudes from side of head; earHollow overlaps both head (carving an open
  // hollow with a 0.40 mm rounded rim) and ear (so `earHollow difference_0 ear`
  // leaves an `A = ear, B = -ear` bowl coincidence zone plus the exposed cut rim).
  const earFrame: ILoftFrame = standAt(12.5, 0, -2.0);
  const hollowFrame: ILoftFrame = standAt(12.5, 0, 2.5);
  const remoteFrame: ILoftFrame = standAt(-24, 0, 0);

  const runVariant = (
    ear: ILoftSolid,
    cutRadius: number,
    cutDetail?: number,
    head: ILoftSolid = headSolid,
    hollow: ILoftSolid = hollowSolid,
  ): {
    readonly mesh: ILoftMesh;
    readonly tree: ILoftComposition;
    readonly earSlabs: number;
    readonly earCoeffs: number;
    readonly ms: number;
  } => {
    let earSlabs: number = 0;
    let earCoeffs: number = 0;
    const countedEar: ILoftSolid = {
      ...ear,
      get nodeSlabs(): Float64Array | undefined {
        ++earSlabs;
        return ear.nodeSlabs;
      },
      triangleCoeffs: new Proxy(ear.triangleCoeffs!, {
        get(target, key): unknown {
          if (typeof key === "string" && Number(key) % 16 === 0) ++earCoeffs;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const earPart: ILoftComposition.IPart = part("ear", countedEar, earFrame);
    const tree: ILoftComposition = {
      type: "union",
      radius: 0,
      children: [
        {
          type: "difference",
          radius: cutRadius,
          ...(cutDetail !== undefined && { detail: cutDetail }),
          children: [
            {
              type: "union",
              radius: 6.97,
              children: [part("head", head), earPart],
            },
            {
              type: "difference",
              radius: 0,
              children: [part("earHollow", hollow, hollowFrame), earPart],
            },
          ],
        },
        part("remote", remoteSolid, remoteFrame),
      ],
    };
    const t0: number = performance.now();
    const mesh: ILoftMesh = contourLoftComposition(tree);
    const ms: number = performance.now() - t0;
    return { mesh, tree, earSlabs, earCoeffs, ms };
  };

  const widened = runVariant(earCoarse, 0.75, undefined);
  const unrefined = runVariant(earCoarse, 0.4, undefined);
  const local = runVariant(earCoarse, 0.4, 0.4);
  const globalRef = runVariant(earFine, 0.4, undefined);
  const allFineTree: ILoftComposition = {
    type: "difference",
    radius: 0.4,
    children: [
      {
        type: "union",
        radius: 6.97,
        children: [part("head", headFine), part("ear", earFine, earFrame)],
      },
      {
        type: "difference",
        radius: 0,
        children: [part("earHollow", hollowFine, hollowFrame), part("ear", earFine, earFrame)],
      },
    ],
  };

  // Measure topology, cracks, turned faces, crumbs, and cut-rim accuracy across all variants.
  const verifyClosed = (label: string, mesh: ILoftMesh): { verts: number; faces: number; euler: number } => {
    assert.deepEqual(mesh.turned, { count: 0, at: null }, `${label}: turned faces`);
    assert.deepEqual(mesh.crumbs, { count: 0, at: null }, `${label}: crumbs`);
    assert.equal(countDoubled(mesh), 0, `${label}: open or non-manifold edges`);
    const verts: number = mesh.positions.length / 3;
    const faces: number = mesh.indices.length / 3;
    const undirected: Set<string> = new Set();
    for (let i: number = 0; i < mesh.indices.length; i += 3) {
      const a: number = mesh.indices[i]!;
      const b: number = mesh.indices[i + 1]!;
      const c: number = mesh.indices[i + 2]!;
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
        undirected.add(u < v ? `${u},${v}` : `${v},${u}`);
      }
    }
    const euler: number = verts - undirected.size + faces;
    // Two disjoint closed components (head+ear + remote) => Euler chi = 4.
    assert.equal(euler, 4, `${label}: expected Euler chi = 4 for 2 closed bodies, got ${euler}`);
    return { verts, faces, euler };
  };

  const mWidened = verifyClosed("widened", widened.mesh);
  const mUnrefined = verifyClosed("unrefined", unrefined.mesh);
  const mLocal = verifyClosed("local", local.mesh);
  const mGlobal = verifyClosed("globalRef", globalRef.mesh);

  // 1. Remote body must remain BIT-EXACT (zero `.31 * solidUnit` origin rephasing!).
  const remoteCoords = (mesh: ILoftMesh): number[] => {
    const out: number[] = [];
    for (let v: number = 0; v < mesh.owners.length; ++v) {
      if (mesh.parts[mesh.owners[v]!] === "remote") {
        out.push(mesh.positions[3 * v]!, mesh.positions[3 * v + 1]!, mesh.positions[3 * v + 2]!);
      }
    }
    return out;
  };
  const remoteUnrefined = remoteCoords(unrefined.mesh);
  const remoteLocal = remoteCoords(local.mesh);
  assert.ok(remoteUnrefined.length > 0);
  assert.deepEqual(remoteLocal, remoteUnrefined, "remote coarse body must be bit-identical without origin rephasing");

  // 2. Cut-rim triangle midpoint error against the all-fine 0.40 mm SDF and each variant's own SDF.
  const rimMidpointError = (
    mesh: ILoftMesh,
    refTree: ILoftComposition,
  ): { maxErr: number; meanErr: number; rimFaces: number } => {
    let maxErr: number = 0;
    let sumErr: number = 0;
    let rimFaces: number = 0;
    for (let i: number = 0; i < mesh.indices.length; i += 3) {
      const a: number = mesh.indices[i]!;
      const b: number = mesh.indices[i + 1]!;
      const c: number = mesh.indices[i + 2]!;
      const names = [mesh.parts[mesh.owners[a]!], mesh.parts[mesh.owners[b]!], mesh.parts[mesh.owners[c]!]];
      if (!names.includes("earHollow")) continue;
      ++rimFaces;
      const mx: number = (mesh.positions[3 * a]! + mesh.positions[3 * b]! + mesh.positions[3 * c]!) / 3;
      const my: number = (mesh.positions[3 * a + 1]! + mesh.positions[3 * b + 1]! + mesh.positions[3 * c + 1]!) / 3;
      const mz: number = (mesh.positions[3 * a + 2]! + mesh.positions[3 * b + 2]! + mesh.positions[3 * c + 2]!) / 3;
      const err: number = Math.abs(readLoftComposition(refTree, mx, my, mz)!.distance);
      if (err > maxErr) maxErr = err;
      sumErr += err;
    }
    return { maxErr, meanErr: rimFaces ? sumErr / rimFaces : 0, rimFaces };
  };
  const rimWidened = rimMidpointError(widened.mesh, allFineTree);
  const rimUnrefined = rimMidpointError(unrefined.mesh, allFineTree);
  const rimLocal = rimMidpointError(local.mesh, allFineTree);
  const rimLocalOwn = rimMidpointError(local.mesh, local.tree);
  const rimGlobal = rimMidpointError(globalRef.mesh, allFineTree);
  assert.ok(rimLocalOwn.maxErr < 0.15, `expected tight local own-SDF maxErr, got ${rimLocalOwn.maxErr}`);
  assert.ok(rimLocalOwn.meanErr < 0.025, `expected tight local own-SDF meanErr, got ${rimLocalOwn.meanErr}`);

  // Local refinement must resolve the 0.40 mm cut rim substantially tighter than coarse unrefined/widened.
  assert.ok(mWidened.faces > 0);
  assert.ok(rimLocal.rimFaces > rimUnrefined.rimFaces, `expected local rim refinement: ${JSON.stringify({ rimUnrefined, rimLocal, rimGlobal })}`);
  assert.ok(
    rimLocal.meanErr < rimUnrefined.meanErr,
    `expected tighter mean rim error with local refinement: ${JSON.stringify({ rimWidened, rimUnrefined, rimLocal, rimGlobal })}`,
  );
  assert.ok(
    rimLocal.meanErr < rimWidened.meanErr,
    `expected tighter mean rim error than widened 0.75 cut: ${JSON.stringify({ rimWidened, rimLocal })}`,
  );

  // 3. Work-count guard: local refinement must stay well below global ear retessellation cost.
  assert.ok(
    mLocal.faces < mGlobal.faces,
    `expected fewer total faces than global ear refinement: ${JSON.stringify({ mUnrefined, mLocal, mGlobal })}`,
  );
  assert.ok(
    local.earCoeffs < globalRef.earCoeffs,
    `expected fewer ear triangle projections than global ear refinement: local=${local.earCoeffs}, global=${globalRef.earCoeffs}, unrefined=${unrefined.earCoeffs}`,
  );

  // 3b. Full-proportion auricle control (larger ear shell vs localized 0.40 mm concha cut)
  // plus m-average scale (ear.detail = 0.8081, cut = 0.4241) and shifted translation (+50, -30, +20).
  const largeEarCoarse: ILoftSolid = bulb(0.8081, 15, 7, 11);
  const largeEarFine: ILoftSolid = bulb(0.4241, 15, 7, 11);
  const runLarge = (
    ear: ILoftSolid,
    cutDetail?: number,
    offset: readonly [number, number, number] = [0, 0, 0],
  ) => {
    let slabs: number = 0;
    let coeffs: number = 0;
    const counted: ILoftSolid = {
      ...ear,
      get nodeSlabs(): Float64Array | undefined {
        ++slabs;
        return ear.nodeSlabs;
      },
      triangleCoeffs: new Proxy(ear.triangleCoeffs!, {
        get(target, key): unknown {
          if (typeof key === "string" && Number(key) % 16 === 0) ++coeffs;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const [dx, dy, dz] = offset;
    const ePart = part("ear", counted, standAt(14 + dx, dy, -3 + dz));
    const mesh = contourLoftComposition({
      type: "difference",
      radius: 0.4241,
      ...(cutDetail !== undefined && { detail: cutDetail }),
      children: [
        {
          type: "union",
          radius: 6.97,
          children: [part("head", headSolid, standAt(dx, dy, dz)), ePart],
        },
        {
          type: "difference",
          radius: 0,
          children: [part("earHollow", hollowSolid, standAt(12.5 + dx, dy, 2.5 + dz)), ePart],
        },
      ],
    });
    return { mesh, slabs, coeffs, faces: mesh.indices.length / 3 };
  };
  const largeUnref = runLarge(largeEarCoarse, undefined);
  const largeLocal = runLarge(largeEarCoarse, 0.4241);
  const largeGlobal = runLarge(largeEarFine, undefined);
  const largeShifted = runLarge(largeEarCoarse, 0.4241, [50, -30, 20]);
  assert.equal(largeShifted.faces, largeLocal.faces);
  assert.equal(largeShifted.slabs, largeLocal.slabs);
  assert.equal(largeShifted.coeffs, largeLocal.coeffs);
  for (const [tag, run] of [["largeLocal", largeLocal], ["largeShifted", largeShifted]] as const) {
    assert.deepEqual(run.mesh.turned, { count: 0, at: null }, `${tag}: turned`);
    assert.deepEqual(run.mesh.crumbs, { count: 0, at: null }, `${tag}: crumbs`);
    assert.equal(countDoubled(run.mesh), 0, `${tag}: doubled`);
  }
  // On a full-proportion auricle, local blend refinement avoids the bulk of global ear retessellation.
  assert.ok(
    largeLocal.faces < 0.85 * largeGlobal.faces,
    `expected large-ear local faces << global: local=${largeLocal.faces}, global=${largeGlobal.faces}, unref=${largeUnref.faces}`,
  );
  assert.ok(
    largeLocal.slabs < 0.7 * largeGlobal.slabs,
    `expected large-ear local slabs << global: local=${largeLocal.slabs}, global=${largeGlobal.slabs}, unref=${largeUnref.slabs}`,
  );
  assert.ok(
    largeLocal.coeffs < 0.65 * largeGlobal.coeffs,
    `expected large-ear local coeffs << global: local=${largeLocal.coeffs}, global=${largeGlobal.coeffs}, unref=${largeUnref.coeffs}`,
  );

  // 4. Edit/restore parity: contouring `detail: undefined` after `detail: 0.4` matches fresh `unrefined` bit-for-bit.
  const restored = runVariant(earCoarse, 0.4, undefined);
  assert.deepEqual(restored.mesh, unrefined.mesh);

  // 5. Shifted-grid & symmetric parity with local blend detail = 0.4 on acute/oblique difference cuts.
  const acuteCut = (k: number): ILoftMesh => {
    const shift: number = 14 + k * 0.75 / 4;
    return contourLoftComposition({
      type: "union",
      radius: 0,
      children: [
        {
          type: "difference",
          radius: 0.4,
          detail: 0.4,
          children: [part("ear", earCoarse), part("hollow", hollowSolid, standAt(2.8, 0, 0))],
        },
        part("grain", bulb(0.75, 1, 1, 1), standAt(shift, shift, shift)),
      ],
    });
  };
  for (const k of [0, 2, 5, 7]) {
    const m: ILoftMesh = acuteCut(k);
    assert.deepEqual(m.turned, { count: 0, at: null }, `acute shift k=${k}`);
    assert.equal(countDoubled(m), 0, `acute shift k=${k} doubled edges`);
  }

  // Symmetric mirror across x = 0 with paired ear/hollow cut.
  const symMesh: ILoftMesh = contourLoftComposition(
    {
      type: "difference",
      radius: 0.4,
      detail: 0.4,
      children: [
        {
          type: "union",
          radius: 6.97,
          children: [
            part("head", headSolid),
            part("ear", earCoarse, earFrame),
            part("ear.right", earCoarse, reflectLoftFrame(earFrame)),
          ],
        },
        {
          type: "difference",
          radius: 0,
          children: [
            part("earHollow", hollowSolid, hollowFrame),
            part("ear", earCoarse, earFrame),
          ],
        },
        {
          type: "difference",
          radius: 0,
          children: [
            part("earHollow.right", hollowSolid, reflectLoftFrame(hollowFrame)),
            part("ear.right", earCoarse, reflectLoftFrame(earFrame)),
          ],
        },
      ],
    },
    true,
  );
  assert.deepEqual(symMesh.turned, { count: 0, at: null });
  assert.deepEqual(symMesh.crumbs, { count: 0, at: null });
  assert.equal(countDoubled(symMesh), 0);
  const symHalf: number = symMesh.positions.length / 2;
  for (let i: number = 0; i < symHalf; i += 3) {
    assert.equal(symMesh.positions[symHalf + i], -symMesh.positions[i]!);
    assert.equal(symMesh.positions[symHalf + i + 1], symMesh.positions[i + 1]);
    assert.equal(symMesh.positions[symHalf + i + 2], symMesh.positions[i + 2]);
  }

  // Public Assembly.mesh and Assembly.prepareDistance parity with IBlend.detail.
  const pubHead: AutoMovieGeometryLoftAssembly.ISketch = bulbSketch(1.4, 10, 9, 9);
  const pubCut: AutoMovieGeometryLoftAssembly.ISketch = bulbSketch(1.9, 5, 4, 4);
  const pubTree: AutoMovieGeometryLoftAssembly.INode = {
    type: "difference",
    radius: 0.4,
    detail: 0.4,
    children: [
      { type: "part", name: "head", sketch: pubHead },
      { type: "part", name: "cut", sketch: pubCut, places: [standAt(7, 0, 0)] },
    ],
  };
  const pubMesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(pubTree);
  const pubDist = AutoMovieGeometryLoftAssembly.prepareDistance(pubTree);
  assert.deepEqual(pubMesh.turned, { count: 0, at: null });
  assert.equal(countDoubled(pubMesh), 0);
  let maxPubDist: number = 0;
  for (let i: number = 0; i < pubMesh.positions.length; i += 3) {
    const d: number = Math.abs(
      pubDist([pubMesh.positions[i]!, pubMesh.positions[i + 1]!, pubMesh.positions[i + 2]!]),
    );
    if (d > maxPubDist) maxPubDist = d;
  }
  assert.ok(maxPubDist < 0.05, `expected Assembly.mesh vertices on prepareDistance zero-set, got ${maxPubDist}`);

  // Invalid blend detail rejected by contourLoftComposition.
  assert.throws(
    () =>
      contourLoftComposition({
        type: "difference",
        radius: 0.4,
        detail: 0,
        children: [part("head", headSolid), part("hollow", hollowSolid, hollowFrame)],
      }),
    RangeError,
  );
});

test("distant fine parts inside a local-blend base incur zero extra reads and do not lower ear cut detail (#9083)", () => {
  const bulbSketch = (
    detail: number,
    rx: number,
    ry: number,
    rz: number,
    rings: number = 9,
    cols: number = 14,
  ): AutoMovieGeometryLoftAssembly.ISketch => ({
    detail,
    rows: Array.from({ length: rings }, (_, i) => {
      const phi: number = (Math.PI * (i + 1)) / (rings + 1);
      const s: number = sinBinary64(phi);
      const c: number = -cosBinary64(phi);
      return Array.from({ length: cols }, (_, j): AutoMovieVector3Tuple => {
        const theta: number = (2 * Math.PI * j) / cols;
        return [rx * s * cosBinary64(theta), ry * c, rz * s * sinBinary64(theta)];
      });
    }),
    start: [0, -ry, 0],
    end: [0, ry, 0],
  });
  const headSolid: ILoftSolid = prepareLoftSolid(bulbSketch(1.2, 12, 12, 12));
  const earSolid: ILoftSolid = prepareLoftSolid(bulbSketch(0.7484, 3.8, 6.2, 4.4));
  const hollowSolid: ILoftSolid = prepareLoftSolid(bulbSketch(1.9, 3.2, 4.4, 3.4));
  const lidSolid: ILoftSolid = prepareLoftSolid(bulbSketch(0.307, 2.2, 1.8, 1.8));
  const earFrame: ILoftFrame = standAt(13.2, 0, 0);
  const hollowFrame: ILoftFrame = standAt(10.8, 0, 0);
  const lidFrame: ILoftFrame = standAt(0, 2.0, 12.2);

  const measure = (
    cutDetail: number | undefined,
  ): { readonly mesh: ILoftMesh; readonly lidSlabs: number; readonly headSlabs: number } => {
    let lidSlabs: number = 0;
    let headSlabs: number = 0;
    const countedLid: ILoftSolid = {
      ...lidSolid,
      get nodeSlabs(): Float64Array | undefined {
        ++lidSlabs;
        return lidSolid.nodeSlabs;
      },
    };
    const countedHead: ILoftSolid = {
      ...headSolid,
      get nodeSlabs(): Float64Array | undefined {
        ++headSlabs;
        return headSolid.nodeSlabs;
      },
    };
    const earPart: ILoftComposition.IPart = part("ear", earSolid, earFrame);
    const tree: ILoftComposition = {
      type: "difference",
      radius: cutDetail !== undefined ? 0.4 : 0.7484,
      ...(cutDetail !== undefined ? { detail: cutDetail } : {}),
      children: [
        {
          type: "union",
          radius: 4.5,
          children: [
            {
              type: "union",
              radius: 0.9,
              children: [part("head", countedHead), part("lid", countedLid, lidFrame)],
            },
            earPart,
          ],
        },
        {
          type: "difference",
          radius: 0,
          children: [part("hollow", hollowSolid, hollowFrame), earPart],
        },
      ],
    };
    return { mesh: contourLoftComposition(tree), lidSlabs, headSlabs };
  };
  const lidBase = measure(undefined);
  const lidLocal = measure(0.4);
  assert.deepEqual(lidLocal.mesh.turned, { count: 0, at: null });
  assert.deepEqual(lidLocal.mesh.crumbs, { count: 0, at: null });
  assert.equal(countDoubled(lidLocal.mesh), 0);
  assert.equal(
    lidLocal.lidSlabs,
    lidBase.lidSlabs,
    `distant fine lid must incur zero extra slab reads (base=${lidBase.lidSlabs}, local=${lidLocal.lidSlabs})`,
  );
  assert.ok(
    lidLocal.headSlabs < lidBase.headSlabs * 1.2,
    `head slab reads should grow minimally with local ear cut (base=${lidBase.headSlabs}, local=${lidLocal.headSlabs})`,
  );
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
