import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame, IAutoMovieSolidSurface } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { applyHumanCageTable } from "./applyHumanCageTable";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCagePelvis } from "./bridgeHumanCagePelvis";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { bridgeHumanCageShoulder } from "./bridgeHumanCageShoulder";
import { capHumanCage } from "./capHumanCage";
import { fitHumanCage } from "./fitHumanCage";
import { humanCageTapeSupport } from "./humanCageTapeSupport";
import { loftHumanCage } from "./loftHumanCage";
import { loftHumanCageChest } from "./loftHumanCageChest";
import { orientHumanCage } from "./orientHumanCage";
import { prepareHumanCageTable } from "./prepareHumanCageTable";
import { realizeHumanCage } from "./realizeHumanCage";
import { shapeHumanCageHip } from "./shapeHumanCageHip";

function empty(): IHumanCage {
  return { vertices: [], faces: [], loops: new Map(), tapes: new Map() };
}

function circle(y: number, angle: number, x: number = 0): IHumanCageVertex {
  const point: AutoMovieVector3Tuple = [x + 10 * Math.cos(angle), y, 10 * Math.sin(angle)];
  return { owner: "trunk", point, station: y, phase: angle };
}

function cylinder(): IHumanCage {
  const cage: IHumanCage = empty();
  const rings: number[][] = loftHumanCage(cage, [80, 90, 100, 110, 120], 8, circle);
  cage.loops.set("waist", rings[2]!);
  capHumanCage(cage, rings[0]!, { ...circle(80, 0), point: [0, 80, 0] });
  capHumanCage(cage, rings.at(-1)!, { ...circle(120, 0), point: [0, 120, 0] });
  orientHumanCage(cage);
  return cage;
}

test("a shoulder reproduces a straight tube in three bands with one jet per boundary vertex", (): void => {
  const cage: IHumanCage = empty();
  const [a] = loftHumanCage(cage, [0], 16, circle);
  const [b] = loftHumanCage(cage, [30], 16, circle);
  let calls: number = 0;
  const surface: IAutoMovieSolidSurface = {
    name: "tube", orientation: 1,
    jet: (y, phase) => {
      ++calls;
      const p: AutoMovieVector3Tuple = circle(y, phase).point;
      return { success: true, value: {
        p, u: [0, 1, 0], v: [-p[2], 0, p[0]], uu: [0, 0, 0], uv: [0, 0, 0], vv: [-p[0], 0, -p[2]],
      } };
    },
  };
  bridgeHumanCageShoulder(cage, surface, surface, a!, b!.reverse());
  assert.equal(calls, 32);
  assert.equal(cage.faces.length, 3 * 16);
  assert.equal(cage.vertices.length, 4 * 16);
  for (const { point: [x, y, z] } of cage.vertices.slice(32)) {
    assert.ok(nclose(Math.hypot(x, z), 10));
    assert.ok(nclose(y, 10) || nclose(y, 20));
  }
  const missing: IAutoMovieSolidSurface = { ...surface, jet: () => ({ success: false, errors: [], value: null }) };
  assert.throws(() => bridgeHumanCageShoulder(cage, surface, missing, a!, b!), /Missing shoulder derivative/u);
});

test("the seat follows the thigh perimeter instead of closing on the buried trunk pole", () => {
  const cage = empty();
  const [rim] = loftHumanCage(cage, [0], 16, circle);
  const rings = loftHumanCage(cage, [5, 7, 10], 16, (y, angle) => {
    const vertex = circle(y, angle);
    const radius = y === 10 ? 14 : 2;
    vertex.point[0] = radius * Math.cos(angle);
    vertex.point[2] = radius * Math.sin(angle);
    return vertex;
  });
  bridgeHumanCagePelvis(cage, rings, rim!.reverse());
  for (const [k, ring] of rings.entries())
    for (const id of ring) {
      const { point: [x, y, z], station } = cage.vertices[id]!;
      assert.equal(y, station);
      assert.equal(y, [5, 7.5, 10][k]);
      assert.ok(nclose(Math.hypot(x, z), [12, 13.375, 14][k]!));
    }
});

test("adjacent tape edits partition each span and keep port holes empty", () => {
  const rows = [[0], [1], [2, -1], [3], [4], [5]];
  const heights = [0, 10, 15, 20, 30, 40];
  const sites = [10, 30, 40];
  const lower = humanCageTapeSupport(rows, heights, sites, 10);
  const upper = humanCageTapeSupport(rows, heights, sites, 30);
  assert.deepEqual(lower.controls, [0, 1, 2, 3]);
  assert.deepEqual(upper.controls, [2, 3, 4]);
  assert.equal(lower.influence!.get(2), 0.84375);
  for (const id of [2, 3])
    assert.equal(lower.influence!.get(id)! + upper.influence!.get(id)!, 1);
  assert.throws(() => humanCageTapeSupport(rows, heights, [10, 10], 10), /ascending/);
});

test("a fitted high hip does not create a new crest between tape levels", () => {
  const controls = [
    80, 0, 170, 95, 10, 195, 60, 30, 150, 50, 42, 120, 40, 60, 130,
  ];
  shapeHumanCageHip({ rows: [[0], [1], [2], [3], [4]], middle: 2 }, controls);
  assert.deepEqual(controls.filter((_, i) => i % 3 === 1), [0, 10, 30, 42, 60]);
  assert.deepEqual(controls.slice(6, 9), [60, 30, 150]);
  assert.ok(controls[5]! < 170 && controls[5]! > 150);
  assert.ok(controls[11]! < 150 && controls[11]! > 130);
});

test("a chest footprint taller than its port continues on the adjacent wall", () => {
  const cage = empty();
  const trunk = {
    at: (station: number, phase: number): IHumanCageVertex => ({
      owner: "trunk", station, phase, point: [10, station, 100 * Math.sin(phase)],
    }),
  };
  const source = {
    site: () => 0, end: 1,
    at: (station: number, phase: number): IHumanCageVertex => ({
      owner: "mass", station, phase,
      point: [10 + 5 * station, 20 * (1 - station) * Math.cos(phase),
        50 - 30 * (1 - station) * Math.sin(phase)],
    }),
  };
  const rows = loftHumanCage(cage, Array.from({ length: 15 }, (_, i) => i - 7), 32, trunk.at,
    [{ name: "chest", row: 1, column: 1, width: 4, height: 12 }]);
  const start = cage.vertices.length;
  loftHumanCageChest(cage, trunk, source, cage.loops.get("chest")!, rows);
  assert.ok(cage.vertices[rows[0]![3]!]!.point[0] > 10);
  for (const { point: [x, y] } of cage.vertices.slice(start)) {
    assert.ok(x >= 10 && x <= 15);
    assert.ok(Math.abs(y) < 6);
  }
  assert.deepEqual(cage.vertices[start]!.point, [15, 0, 50]);
  assert.equal(cage.faces.filter((face) => face.includes(start)).length, 4);
  const transverse = cage.vertices.slice(start).filter(({ point }) => point[1] === 0);
  assert.equal(transverse.length, 15);
  assert.equal(transverse.filter(({ point }) => point[2] === 50).length, 1);
});

test("a rounded cap samples its native support at the reduced pitch", (): void => {
  const cage: IHumanCage = empty();
  const [rim] = loftHumanCage(cage, [0], 16, circle);
  const tip: IHumanCageVertex = { ...circle(100, 0), point: [0, 100, 0] };
  let calls: number = 0;
  capHumanCage(cage, rim!, tip, (station, phase) => {
    ++calls;
    const radius: number = Math.sqrt(100 - station);
    return { owner: "trunk", station, phase, point: [radius * Math.cos(phase), station, radius * Math.sin(phase)] };
  });
  assert.equal(calls, 8);
  for (const { point: [x, y, z] } of cage.vertices.slice(16, 24)) {
    assert.equal(y, 75);
    assert.ok(nclose(Math.hypot(x, z), 5));
  }
});

test("one prepared table transports an edit and a partial read visits only the requested row", (): void => {
  const cage: IHumanCage = cylinder();
  const { stencils, coordinates } = prepareHumanCageTable(cage);
  const rim: Int32Array = stencils.semanticLoops.waist!;
  const wrap: number = coordinates[3 * rim.at(-1)! + 2]!;
  assert.ok(nclose(Math.sin(wrap), -Math.sin(Math.PI / 8)));
  const controls: number[] = cage.vertices.flatMap((v) => v.point);
  const before: Float64Array = new Float64Array(3 * stencils.refinedVertexCount);
  const after: Float64Array = new Float64Array(before.length);
  applyHumanCageTable(stencils, controls, before);
  for (let i = 0; i < controls.length; i += 3) controls[i] = controls[i]! + 11;
  let reads: number = 0;
  const observed: number[] = new Proxy(controls, {
    get: (values, key) => {
      if (typeof key === "string" && key !== "length") ++reads;
      return Reflect.get(values, key);
    },
  });
  const vertex: number = rim[1]!;
  applyHumanCageTable(stencils, observed, after, new Set([vertex]));
  assert.equal(reads, 3 * (stencils.offsets[vertex + 1]! - stencils.offsets[vertex]!));
  assert.ok(reads < 3 * stencils.indices.length);
  assert.equal(after[3 * rim[0]!], 0);
  assert.ok(nclose(after[3 * vertex]!, before[3 * vertex]! + 11));
  applyHumanCageTable(stencils, controls, after);
  for (let i = 0; i < after.length; ++i)
    assert.ok(nclose(after[i]!, before[i]! + (i % 3 === 0 ? 11 : 0)));
});

test("a taut waist tape on the published limit polygon recovers an edited circumference", (): void => {
  const cage: IHumanCage = cylinder();
  const table = prepareHumanCageTable(cage);
  const frame: IAutoMovieLoftSectionFrame = { origin: [0, 100, 0], u: [1, 0, 0], v: [0, 0, 1] };
  const loop: Int32Array = table.stencils.semanticLoops.waist!;
  for (const target of [65, 56, 65]) {
    cage.tapes.set("waist", { target, controls: cage.loops.get("waist")!, horizontal: true, frame });
    const { positions } = realizeHumanCage(cage, table);
    let length: number = 0;
    for (const [i, vertex] of loop.entries()) {
      const a: number = 3 * vertex;
      const b: number = 3 * loop[(i + 1) % loop.length]!;
      length += Math.hypot(positions[b]! - positions[a]!, positions[b + 2]! - positions[a + 2]!);
    }
    assert.ok(nclose(length * 1000, target, 1));
  }
});

test("a matching tape visits each stencil weight once and a missing torso section is refused", (): void => {
  const cage: IHumanCage = cylinder();
  const { stencils } = prepareHumanCageTable(cage);
  const initial: Float64Array = fitHumanCage(cage, stencils);
  const loop: Int32Array = stencils.semanticLoops.waist!;
  let target: number = 0;
  for (const [i, id] of loop.entries()) {
    const next: number = loop[(i + 1) % loop.length]!;
    target += Math.hypot(initial[3 * id]! - initial[3 * next]!, initial[3 * id + 2]! - initial[3 * next + 2]!);
  }
  const frame: IAutoMovieLoftSectionFrame = { origin: [0, 100, 0], u: [1, 0, 0], v: [0, 0, 1] };
  cage.tapes.set("waist", { target, controls: cage.loops.get("waist")!, horizontal: true, frame });
  let reads: number = 0;
  const weights = new Proxy(stencils.weights, {
    get: (values, key) => {
      if (typeof key === "string" && key !== "length") ++reads;
      return Reflect.get(values, key);
    },
  });
  assert.deepEqual(fitHumanCage(cage, { ...stencils, weights }), initial);
  assert.equal(reads, stencils.weights.length);
  for (const [i, v] of cage.vertices.entries()) cage.vertices[i] = { ...v, owner: "arm.left" };
  assert.throws(() => fitHumanCage(cage, stencils), /Missing torso section/u);
});

test("a missing panel, a duplicate face and a port extending past a rim are refused", (): void => {
  const cage: IHumanCage = cylinder();
  const last: number[] = cage.faces.pop()!;
  assert.throws(() => orientHumanCage(cage), /Open cage boundary/u);
  cage.faces.push(last, last);
  assert.throws(() => orientHumanCage(cage), /Overused cage edge/u);
  assert.throws(() => loftHumanCage(empty(), [0, 1, 2], 8, circle,
    [{ name: "exit", width: 2, height: 1, row: 1, column: -1 }]), /Unbounded port/u);
});

for (const [branches, edges, panels] of [[2, 16, 8], [4, 8, 6], [5, 8, 8]] as const)
  test(`${branches} branches share one connected quad sheet with oppositely wound seams`, (): void => {
    const cage: IHumanCage = empty();
    const roots: number[][] = [];
    for (let i = 0; i < branches; ++i) {
      const x: number = 25 * i;
      const [root, end] = loftHumanCage(cage, [0, 20], edges, (y, angle) => circle(y, angle, x));
      roots.push(root!);
      capHumanCage(cage, end!, { ...circle(25, 0), point: [x, 25, 0] });
    }
    const initial: number = cage.faces.length;
    const rim: number[] = branchHumanCage(cage, roots, branches === 2);
    assert.equal(cage.faces.length - initial, panels);
    const host: number[] = loftHumanCage(cage, [-20], branches === 2 ? 32 : 20, circle)[0]!;
    bridgeHumanCage(cage, host, rim);
    capHumanCage(cage, host, { ...circle(-25, 0), point: [0, -25, 0] });
    orientHumanCage(cage);
    const { stencils } = prepareHumanCageTable(cage);
    // A closed, connected sphere with quad faces has V = F + 2.
    assert.equal(stencils.refinedVertexCount, stencils.quads.length / 4 + 2);
  });
