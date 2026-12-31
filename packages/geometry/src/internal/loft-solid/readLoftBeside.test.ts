import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftBeside } from "./ILoftBeside";
import type { ILoftComposition } from "./ILoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftBeside } from "./readLoftBeside";

const { cos, sin } = AutoMovieGeometryMath;
const RADIUS: number = 10;
const CELL: number = 0.8;

/** A ball about a place on the x axis. */
const ball = (x: number): ILoftComposition.IPart => ({
  type: "part", name: `${x}`, frame: null, root: 0,
  solid: prepareLoftSolid({
    detail: CELL, start: [x, -RADIUS, 0], end: [x, RADIUS, 0],
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = RADIUS * sin(Math.PI * i / 8);
      return [x + wide * cos(Math.PI * j / 8), -RADIUS * cos(Math.PI * i / 8), wide * sin(Math.PI * j / 8)];
    })),
  }),
});

const OPEN: ILoftBeside = { far: 2, cell: CELL, width: 0, fold: 0 };

test("a ball reads the skin of another one near their crossing, and searches no whole ball for it", () => {
  const [part, other]: ILoftComposition.IPart[] = [ball(0), ball(13)];
  // A triangle is measured from its row of sixteen numbers, whose first one it reads once.
  let measured: number = 0;
  const triangleCoeffs = new Proxy(other!.solid.triangleCoeffs!, {
    get: (rows, key) => {
      if (Number(key) % 16 === 0) ++measured;
      return Reflect.get(rows, key, rows) as unknown;
    },
  });
  const { others, depth } = readLoftBeside({
    part: part!, joins: [{ part: { ...other!, solid: { ...other!.solid, triangleCoeffs } }, cell: CELL, width: 2, cuts: [] }],
    cutters: [], open: OPEN,
  });
  const { positions } = part!.solid;
  let near: number = 0;
  for (const [v, { far }] of others.entries()) {
    const [x, y, z] = positions.slice(3 * v, 3 * v + 3) as unknown as AutoMovieVector3Tuple;
    const expected: number = Math.sqrt((x - 13) * (x - 13) + y * y + z * z) - RADIUS;
    // A cubic through sixteen points leaves a circle by less than a thousandth of its radius.
    if (Math.abs(expected) < 1.95) {
      ++near;
      assert.ok(Math.abs(far - expected) < 0.03, `${far} instead of ${expected}`);
    } else if (expected > 2.05) assert.equal(far, OPEN.far);
    // The search reaches further than the join by the rise of the skin over its triangles, and a reading adds that rise.
    else if (expected < -2.05 - 2 * other!.solid.rise) assert.equal(far, -Infinity);
    else assert.ok(far === -Infinity || Math.abs(far - expected) < 0.03, `${far} instead of ${expected}`);
  }
  assert.ok(near > 50);
  // The answer of the vertex before bounds the next one by a cell more than its distance d <= 2. A ball of radius
  // 2 + 0.8 cuts a disc of radius sqrt(2.8 ** 2 - 2 ** 2) < 2 out of the skin, 12 square units or 38 triangles of
  // 0.8 * 0.8 / 2, and the leaves that reach into it hold about as many again. Every vertex that is near is searched.
  assert.ok(measured > near && measured <= 76 * near, `${measured} triangles for ${near} vertices`);
  assert.ok(other!.solid.triangles.length / 3 > 760);
  // The depth of a vertex is measured only when somebody asks for more than is known of it.
  const deep: number = others.findIndex(({ far }) => far === -Infinity);
  assert.equal(depth(deep, 1), Infinity);
  const [x, y, z] = positions.slice(3 * deep, 3 * deep + 3) as unknown as AutoMovieVector3Tuple;
  assert.ok(Math.abs(depth(deep, 100) - (RADIUS - Math.sqrt((x - 13) * (x - 13) + y * y + z * z))) < 0.03);
});

test("of two balls that hold a vertex the deeper one is read, whichever comes first", () => {
  // At the end of the ball on the x axis one skin stands 0.5 ahead and the other one 1.5.
  const [part, shallow, deeper]: ILoftComposition.IPart[] = [ball(0), ball(19.5), ball(18.5)];
  const joins = [shallow!, deeper!].map((one) => ({ part: one, cell: CELL, width: 0, cuts: [] }));
  const { positions } = part!.solid;
  let last: number = 0;
  for (let v: number = 0; v < positions.length / 3; ++v) if (positions[3 * v]! > positions[3 * last]!) last = v;
  for (const order of [joins, [...joins].reverse()]) {
    const { others, depth } = readLoftBeside({ part: part!, joins: order, cutters: [], open: OPEN });
    assert.ok(others[last]!.far < -0.8);
    assert.ok(Math.abs(depth(last, 100) - 1.5) < 0.03, `${depth(last, 100)}`);
  }
});

test("reuses precomputed loose vertex list across placements without rescanning all triangle corners", () => {
  const base: ILoftComposition.IPart = ball(0);
  // Append one unreferenced loose vertex sitting at (13, 0, 0) beside the far ball at (13, 0, 0).
  const baseVerts: number = base.solid.positions.length / 3;
  const positions: Float64Array = new Float64Array(base.solid.positions.length + 3);
  positions.set(base.solid.positions);
  positions.set([13, 0, 0], base.solid.positions.length);
  const normals: Float64Array = new Float64Array(base.solid.normals.length + 3);
  normals.set(base.solid.normals);
  normals.set([1, 0, 0], base.solid.normals.length);
  const charts: Float64Array = new Float64Array(base.solid.charts.length + 2);
  charts.set(base.solid.charts);
  let cornerReads: number = 0;
  const countedTriangles: Int32Array = new Proxy(base.solid.triangles, {
    get(target, prop): unknown {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++cornerReads;
      const val: unknown = Reflect.get(target, prop, target);
      return typeof val === "function" ? val.bind(target) : val;
    },
  });
  const solidWithLoose = {
    ...base.solid,
    positions,
    normals,
    charts,
    triangles: countedTriangles,
    loose: Int32Array.of(baseVerts),
  };
  // Place a far join at x = 100 so BVH prunes every triangle of base (0 triangle visits in visit()).
  // Only the loose vertex at (13, 0, 0) is settled in the unreferenced pass, touching 0 triangle corners.
  const farOther: ILoftComposition.IPart = ball(100);
  const firstRun = readLoftBeside({
    part: { ...base, solid: solidWithLoose },
    joins: [{ part: farOther, cell: CELL, width: 1, cuts: [] }],
    cutters: [],
    open: OPEN,
  });
  const secondRun = readLoftBeside({
    part: { ...base, frame: { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 5, 0] }, solid: solidWithLoose },
    joins: [{ part: farOther, cell: CELL, width: 1, cuts: [] }],
    cutters: [],
    open: OPEN,
  });
  // Old code walked all solid.triangles (3 * T > 2000) per call = >4000 corner reads across two placements.
  assert.equal(cornerReads, 0);
  // Positive control: a join near the loose vertex at (13, 0, 0) settles the loose vertex while a pruned used vertex stays open.
  const nearLoose = readLoftBeside({
    part: { ...base, solid: solidWithLoose },
    joins: [{ part: ball(20), cell: CELL, width: 1, cuts: [] }],
    cutters: [],
    open: OPEN,
  });
  assert.ok(nearLoose.others[baseVerts]!.far < 0);
  assert.equal(nearLoose.others[0]!.far, OPEN.far);
  assert.equal(firstRun.others.length, baseVerts + 1);
  assert.equal(secondRun.others.length, baseVerts + 1);
});

test("prunes empty neighbors, deep-inside FEW-leaf boxes, and Lipschitz-certified vertices cleanly (#8224)", () => {
  const part: ILoftComposition.IPart = ball(0);
  // Empty neighbors return open immediately with zero solid triangle/position work.
  let emptyReads: number = 0;
  const emptyTracked: ILoftComposition.IPart = {
    ...part,
    solid: {
      ...part.solid,
      triangles: new Proxy(part.solid.triangles, {
        get(target, prop): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++emptyReads;
          return Reflect.get(target, prop, target) as unknown;
        },
      }),
    },
  };
  const emptyResult = readLoftBeside({ part: emptyTracked, joins: [], cutters: [], open: OPEN });
  assert.equal(emptyReads, 0);
  assert.equal(emptyResult.others.length, part.solid.positions.length / 3);
  assert.ok(emptyResult.others.every((entry) => entry === OPEN));

  // Deep penetration (centers 4 apart, radius 10): most interior vertices lie deep inside `other`
  // beyond `width = 1.5`, so FEW-leaf pruning + 1-Lipschitz ball certificates skip redundant triangle searches
  // while matching an independent per-vertex direct oracle.
  const other: ILoftComposition.IPart = ball(4);
  let coeffReads: number = 0;
  const trackedOther: ILoftComposition.IPart = {
    ...other,
    solid: {
      ...other.solid,
      triangleCoeffs: new Proxy(other.solid.triangleCoeffs!, {
        get(target, prop): unknown {
          if (typeof prop === "string" && Number(prop) % 16 === 0) ++coeffReads;
          return Reflect.get(target, prop, target) as unknown;
        },
      }),
    },
  };
  const { others, depth } = readLoftBeside({
    part,
    joins: [{ part: trackedOther, cell: CELL, width: 1.5, cuts: [] }],
    cutters: [],
    open: OPEN,
  });
  const { positions } = part.solid;
  let deepCount: number = 0;
  let bandCount: number = 0;
  for (let v: number = 0; v < others.length; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const expected: number = Math.hypot(x - 4, y, z) - RADIUS;
    const far: number = others[v]!.far;
    if (expected < -1.6 - 2 * other.solid.rise) {
      ++deepCount;
      assert.equal(far, -Infinity);
    } else if (expected > 1.6) {
      assert.equal(far, OPEN.far);
    } else if (Math.abs(expected) < 1.4) {
      ++bandCount;
      assert.ok(Math.abs(far - expected) < 0.03, `v=${v}: ${far} vs ${expected}`);
    }
  }
  assert.ok(deepCount > 100 && bandCount > 40);
  // Exact depth query on a certified deep-inside vertex still resolves accurately.
  const sampleDeep: number = others.findIndex((entry) => entry.far === -Infinity);
  assert.ok(sampleDeep >= 0);
  const dx: number = positions[3 * sampleDeep]! - 4;
  const dy: number = positions[3 * sampleDeep + 1]!;
  const dz: number = positions[3 * sampleDeep + 2]!;
  assert.ok(Math.abs(depth(sampleDeep, 100) - (RADIUS - Math.hypot(dx, dy, dz))) < 0.03);
  assert.ok(coeffReads > 0 && coeffReads < 60 * (bandCount + deepCount), `coeffReads=${coeffReads}`);
});

test("dual empty spheres from previous vertex witness skip ray casts in readLoftBeside while flipping across boundary", () => {
  const part: ILoftComposition.IPart = ball(0);
  const other: ILoftComposition.IPart = ball(11);
  // Count solid.triangles reads on `other`: nearestLoftTriangle uses triangleCoeffs,
  // while crossLoftSolid (winding ray cast) reads solid.triangles heavily on each hit leaf.
  let triReads: number = 0;
  const trackedOther: ILoftComposition.IPart = {
    ...other,
    solid: {
      ...other.solid,
      triangles: new Proxy(other.solid.triangles, {
        get(target, prop): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++triReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      }),
    },
  };
  const { others } = readLoftBeside({
    part,
    joins: [{ part: trackedOther, cell: CELL, width: 2.5, cuts: [] }],
    cutters: [],
    open: OPEN,
  });
  // Verify exact sign transitions across the boundary of `other` (both outside > 0 and inside < 0).
  const { positions } = part.solid;
  let positiveNear: number = 0;
  let negativeNear: number = 0;
  for (let v: number = 0; v < others.length; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const expected: number = Math.hypot(x - 11, y, z) - RADIUS;
    const far: number = others[v]!.far;
    if (expected > 0.25 && expected < 2.2) {
      ++positiveNear;
      assert.ok(far > 0 && Math.abs(far - expected) < 0.04, `v=${v}: ${far} vs ${expected}`);
    } else if (expected < -0.25 && expected > -2.2) {
      ++negativeNear;
      assert.ok(far < 0 && Math.abs(far - expected) < 0.04, `v=${v}: ${far} vs ${expected}`);
    }
  }
  assert.ok(positiveNear > 20 && negativeNear > 20);
  // With dual empty spheres in both settle and visit pruning, triangle reads stay well below
  // casting a full BVH ray per vertex (ball has ~768 triangle entries; >50% of band & visit ray casts drop).
  assert.ok(triReads < 30 * (positiveNear + negativeNear), `triReads=${triReads}`);
});
