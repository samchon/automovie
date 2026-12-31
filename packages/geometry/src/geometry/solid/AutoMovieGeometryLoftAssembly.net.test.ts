import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftAssembly } from "./AutoMovieGeometryLoftAssembly";

const { cos, sin } = AutoMovieGeometryMath;

/** A plane that is not the one at x = 0, and does not pass through the origin. */
const LEVEL: AutoMovieGeometryLoftAssembly.IPlane = { point: [5, -7, 2], normal: [0, 0, 3] };

/** A ball of so many sketches, whose places on the scale from pole to pole do not depend on their number. */
const ball = ([x, y, z]: AutoMovieVector3Tuple, radius: number, count: number): AutoMovieGeometryLoftAssembly.ISketch => {
  const places: number[] = Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
  return {
    detail: 1.5, places, start: [x, y - radius, z], end: [x, y + radius, z],
    rows: places.map((share) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = radius * sin(Math.PI * share);
      return [x + wide * cos(Math.PI * j / 8), y - radius * cos(Math.PI * share), z + wide * sin(Math.PI * j / 8)];
    })),
  };
};

/** A ball and its reflection across the plane, joined. */
const twins = (depth: number, radius: number, count: number): AutoMovieGeometryLoftAssembly.INode => {
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([1, 3, 2 + depth], radius, count);
  return { type: "union", radius: 1, children: [
    { type: "part", name: "front", sketch }, { type: "part", name: "back", sketch, places: [AutoMovieGeometryLoftAssembly.reflection(LEVEL)] },
  ] };
};

test("a net is carried to parts of another size with another number of sketches, across a plane anywhere", () => {
  const { net, mesh } = AutoMovieGeometryLoftAssembly.prepareNet(twins(6, 10, 7), LEVEL);
  const [depth, radius] = [7, 12];
  let visits = 0;
  const carried = AutoMovieGeometryLoftAssembly.carry(net, twins(depth, radius, 11), LEVEL, {
    cut: mesh.positions,
    land(id, foot, normal, along, round, height, from, point) {
      assert.equal(id, visits++);
      if (!along && !round) assert.deepEqual(from, foot.map((v, j) => v + height * normal[j]!));
      assert.ok(point[0] > 0);
    },
  });
  assert.equal(visits, net.count);
  assert.equal(carried.incompatible, null);
  const { positions: p, normals: n, lost } = carried;
  assert.deepEqual(lost, []);
  const half: number = p.length / 2;
  let seen: number = 0;
  for (let i: number = 0; i < half; i += 3) {
    // The other half is the reflection up to the rounding of the way to the plane and back.
    assert.ok(Math.abs(p[half + i]! - p[i]!) <= 1e-12);
    assert.ok(Math.abs(p[half + i + 2]! + p[i + 2]! - 4) <= 1e-12);
    assert.ok(Math.abs(n[half + i + 2]! + n[i + 2]!) <= 1e-12);
    // Away from the join every vertex lies on its ball, and its normal points out of it.
    const side: number = p[i + 2]! > 2 ? 1 : -1;
    const out: AutoMovieVector3Tuple = [p[i]! - 1, p[i + 1]! - 3, p[i + 2]! - 2 - side * depth];
    if (Math.abs(p[i + 2]! - 2) < 2) continue;
    ++seen;
    const far: number = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]);
    // Beside the poles a cubic whose end is free lies between the ball and the chord of one step, and elsewhere far closer.
    const step: number = Math.PI / 12;
    assert.ok(Math.abs(far - radius) < radius * step * step / 8, `${far}`);
    assert.ok((out[0] * n[i]! + out[1] * n[i + 1]! + out[2] * n[i + 2]!) / far > 0.99);
  }
  assert.ok(seen > 50);
});

test("the parts that no longer meet are named", () => {
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(twins(6, 10, 7));
  const carried = AutoMovieGeometryLoftAssembly.carry(net, twins(13, 10, 7));
  assert.equal(carried.incompatible, null);
  const { lost } = carried;
  assert.ok(lost.length > 0);
  assert.equal(carried.lostCrossings.length, lost.length);
  const originals = new Set(net.crossings);
  for (const [i, crossing] of carried.lostCrossings.entries()) {
    assert.ok(originals.has(crossing));
    assert.deepEqual(crossing.on.map(({ part }) => net.parts[part]), lost[i]);
  }
  for (const names of lost) assert.deepEqual([...names].sort(), ["back", "front"]);
});

test("a new join is reported even when both parts already lay within the search band", () => {
  const { net, mesh } = AutoMovieGeometryLoftAssembly.prepareNet(twins(12, 10, 7));
  const apart = AutoMovieGeometryLoftAssembly.carry(net, twins(22, 10, 7));
  const met = AutoMovieGeometryLoftAssembly.carry(net, twins(6, 10, 7), undefined, { cut: mesh.positions });
  assert.equal(apart.incompatible, null);
  assert.equal(met.incompatible, null);
  assert.deepEqual(apart.added, []);
  assert.deepEqual(apart.addedWitnesses, []);
  assert.deepEqual(met.added, [["front", "back"]]);
  assert.equal(met.addedWitnesses.length, 1);
  const hit: AutoMovieGeometryLoftAssembly.IAddedJoin = met.addedWitnesses[0]!;
  assert.equal(net.owners[hit.vertex], hit.owner);
  assert.deepEqual([net.parts[hit.owner], net.parts[hit.other]].sort(), ["back", "front"]);
  const saved = net.near.subarray(net.starts[hit.vertex]!, net.starts[hit.vertex + 1]!);
  assert.equal(hit.near, saved.includes(hit.other));
  assert.equal(hit.joined, false);
  assert.equal(hit.unchanged, false);
  assert.equal(hit.originalReach, null);
  assert.equal(hit.original, undefined);
  assert.equal(hit.width, 1);
  assert.equal(hit.gap, Math.sqrt(3) * 1.5);
  assert.ok(hit.radius > 0 && hit.radius <= hit.span);
  assert.equal(hit.reach, hit.radius + (hit.width + hit.gap) + hit.rise);
  assert.ok(hit.distance >= 0 && hit.distance < hit.reach);
  assert.deepEqual(met.lost, []);
});

test("changing only a placement in the saved sketch can create a join", () => {
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([0, 0, 0], 10, 7);
  const origin: [number, number, number] = [24, 0, 0];
  const tree: AutoMovieGeometryLoftAssembly.INode = { type: "union", radius: 1, children: [
    { type: "part", name: "left", sketch },
    { type: "part", name: "right", sketch, places: [{ origin, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }] },
  ] };
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(tree);
  // The two skins are four units apart. Their incident triangles
  // can reach into the search band without any change to the join.
  const unchanged = AutoMovieGeometryLoftAssembly.carry(net, tree);
  assert.equal(unchanged.incompatible, null);
  assert.deepEqual(unchanged.added, []);
  origin[0] = 12;
  const moved = AutoMovieGeometryLoftAssembly.carry(net, tree);
  assert.equal(moved.incompatible, null);
  assert.deepEqual(moved.added, [["left", "right"]]);
});

test("a changed tree, frame or winding is refused before reading saved vertices", () => {
  const sketch = ball([0, 0, 0], 6, 6);
  const part: AutoMovieGeometryLoftAssembly.IPart = { type: "part", name: "one", sketch };
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(part);
  const unread: AutoMovieGeometryLoftAssembly.INet = {
    ...net,
    get near(): Int32Array { throw new Error("read a stale neighbourhood"); },
    get indices(): Uint32Array { throw new Error("read stale faces"); },
  };
  for (const changed of [
    AutoMovieGeometryLoftAssembly.carry(unread, twins(3, 6, 6)),
    AutoMovieGeometryLoftAssembly.carry(unread, { ...part, name: "two" }),
    AutoMovieGeometryLoftAssembly.carry(unread, part, LEVEL),
    AutoMovieGeometryLoftAssembly.carry(unread, { ...part, places: [AutoMovieGeometryLoftAssembly.reflection(LEVEL)] }),
    AutoMovieGeometryLoftAssembly.carry(unread, { ...part, sketch: { ...sketch, rows: sketch.rows.map((row) => [...row].reverse()) } }),
  ]) {
    assert.ok(changed.incompatible?.length);
    assert.equal("positions" in changed, false);
  }
});

test("a named turn requires the same landmark, column and chart address", () => {
  const part = (count: number, row: number, column: number, landmark?: string): AutoMovieGeometryLoftAssembly.IPart => ({
    type: "part", name: "one",
    sketch: { ...ball([0, 0, 0], 6, count), turns: [{ row, points: [column], ...(landmark ? { landmark } : {}) }] },
  });
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(part(7, 3, 4, "bend"));
  assert.equal(AutoMovieGeometryLoftAssembly.carry(net, part(9, 4, 4, "bend")).incompatible, null);
  for (const changed of [
    part(9, 4, 4), part(9, 4, 4, "joint"), part(9, 4, 5, "bend"), part(9, 3, 4, "bend"),
  ]) assert.ok(AutoMovieGeometryLoftAssembly.carry(net, changed).incompatible?.length);
});

test("a resized ball keeps outward faces and publishes the landed chart", () => {
  const original: AutoMovieGeometryLoftAssembly.IPart = { type: "part", name: "one", sketch: ball([0, 0, 0], 7, 7) };
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(original);
  const sketch = ball([0, 0, 0], 8, 9);
  const changed = AutoMovieGeometryLoftAssembly.carry(net, { ...original, sketch });
  assert.equal(changed.incompatible, null);
  const { positions, charts, residual, turned } = changed;
  assert.equal(turned.count, 0);
  assert.ok(residual.distance >= 0 && residual.distance <= 0.01 * sketch.detail);
  assert.equal(charts.length, 2 * net.owners.length);
  const samples = AutoMovieGeometryLoftAssembly.sample(sketch, charts);
  for (let i = 0; i < samples.length; ++i)
    assert.ok(Math.abs(samples[i]! - positions[i]!) <= sketch.detail, `coordinate ${i}`);
  const ix = net.indices;
  for (let k = 0; k < ix.length; k += 3) {
    const [a, b, c] = [3 * ix[k]!, 3 * ix[k + 1]!, 3 * ix[k + 2]!];
    // A sphere centred at the origin has positive signed tetrahedral
    // volume at every outward face, independently of its shading normals.
    let volume = 0;
    for (let i = 0; i < 3; ++i) {
      const j = (i + 1) % 3;
      const l = (i + 2) % 3;
      volume += positions[a + i]! * (positions[b + j]! * positions[c + l]! - positions[b + l]! * positions[c + j]!);
    }
    assert.ok(volume > 0);
  }
});

test("the faces of a straight tube stay within one detail of the tube when it is carried to a bent one", () => {
  const detail: number = 1.5;
  /** A tube of radius 5 round a line of length 48, which is an arc of this radius or straight. */
  const tube = (bend: number, finest: number): AutoMovieGeometryLoftAssembly.ISketch => {
    const place = (along: number, wide: number, aside: number): AutoMovieVector3Tuple => bend === Infinity
      ? [along, wide, aside]
      : [(bend - wide) * sin(along / bend), bend - (bend - wide) * cos(along / bend), aside];
    return {
      detail: finest, start: place(-4, 0, 0), end: place(52, 0, 0),
      rows: Array.from({ length: 13 }, (_, i) => Array.from({ length: 16 }, (__, j) =>
        place(4 * i, 5 * cos(Math.PI * j / 8), 5 * sin(Math.PI * j / 8)))),
    };
  };
  const part = (sketch: AutoMovieGeometryLoftAssembly.ISketch): AutoMovieGeometryLoftAssembly.IPart => ({ type: "part", name: "tube", sketch });
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(part(tube(Infinity, detail)));
  const carried = AutoMovieGeometryLoftAssembly.carry(net, part(tube(40, detail)));
  assert.equal(carried.incompatible, null);
  const { positions: p } = carried;
  // The reference misses its loft by one of its own details, a tenth of the detail of the net.
  const read = AutoMovieGeometryLoftAssembly.prepareDistance(tube(40, detail / 10));
  let far: number = 0;
  for (let k: number = 0; k < net.indices.length; k += 3) for (const shares of [[1, 1, 1], [2, 1, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) {
    const whole: number = shares[0]! + shares[1]! + shares[2]!;
    const [x, y, z]: number[] = [0, 1, 2].map((a) =>
      shares.reduce((sum, share, i) => sum + share / whole * p[3 * net.indices[k + i]! + a]!, 0));
    far = Math.max(far, Math.abs(read([x!, y!, z!])));
  }
  assert.ok(far > 0 && far <= detail * 1.1, `${far}`);
});

test("a carried net tells faces that cut across a bend although all of its vertices lie on the tube", () => {
  /** A tube of radius 3 round a line of length 24, which is an arc of radius 8 or straight. */
  const tube = (bent: boolean): AutoMovieGeometryLoftAssembly.IPart => {
    const place = (along: number, wide: number, aside: number): AutoMovieVector3Tuple => bent
      ? [(8 - wide) * sin(along / 8), 8 - (8 - wide) * cos(along / 8), aside]
      : [along, wide, aside];
    return { type: "part", name: "tube", sketch: {
      detail: 1.5, start: place(-3, 0, 0), end: place(27, 0, 0),
      rows: Array.from({ length: 7 }, (_, i) => Array.from({ length: 16 }, (__, j) =>
        place(4 * i, 3 * cos(Math.PI * j / 8), 3 * sin(Math.PI * j / 8)))),
    } };
  };
  const { net, mesh } = AutoMovieGeometryLoftAssembly.prepareNet(tube(false), undefined, 3);
  assert.deepEqual(mesh.faces!.open, { count: 0, at: null });
  const plain = AutoMovieGeometryLoftAssembly.carry(net, tube(true));
  assert.equal(plain.incompatible, null);
  assert.equal("faces" in plain, false);

  // An edge along the outer side spans half a radian at 11 from the middle of the bend, which leaves the tube by a third.
  const strict = AutoMovieGeometryLoftAssembly.carry(net, tube(true), undefined, undefined, 0.2);
  assert.equal(strict.incompatible, null);
  // The vertices land in the same places, each within a hundredth of the detail.
  strict.positions.forEach((v, i) => assert.ok(Math.abs(v - plain.positions[i]!) <= 0.03));
  assert.ok(strict.residual.distance <= 0.015);
  assert.ok(strict.faces!.open.count > 0);
  assert.ok(strict.faces!.farthest.distance > 0.2);
  // The same net keeps a tolerance as wide as the tube.
  const wide = AutoMovieGeometryLoftAssembly.carry(net, tube(true), undefined, undefined, 3);
  assert.equal(wide.incompatible, null);
  assert.deepEqual(wide.faces!.open, { count: 0, at: null });
});

test("a part that joins nothing lands in the same places whether or not its faces are indexed", () => {
  /** A ring of radius 12 with a round section. */
  const ring = (size: number): AutoMovieGeometryLoftAssembly.ISketch => ({
    detail: 1,
    rows: Array.from({ length: 12 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
      const far: number = size * (12 + 4 * cos(Math.PI * j / 8));
      return [far * cos(Math.PI * i / 6), size * 4 * sin(Math.PI * j / 8), far * sin(Math.PI * i / 6)];
    })),
  });
  /** A tube that widens from its middle sketch on and breaks there, also at its seam. */
  const cone = (size: number): AutoMovieGeometryLoftAssembly.ISketch => ({
    detail: 1, start: [0, -3 * size, 0], end: [0, 27 * size, 0], turns: [{ row: 4, points: [0, 8] }],
    rows: Array.from({ length: 9 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
      const far: number = size * (5 + Math.max(0, i - 4) / 2);
      return [far * cos(Math.PI * j / 8), 3 * i * size, far * sin(Math.PI * j / 8)];
    })),
  });
  const reversed = (size: number): AutoMovieGeometryLoftAssembly.ISketch => {
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = ring(size);
    return { ...sketch, rows: sketch.rows.map((row) => [...row].reverse()) };
  };
  for (const draw of [ring, cone, reversed]) {
    const part = (size: number): AutoMovieGeometryLoftAssembly.IPart => ({ type: "part", name: "one", sketch: draw(size) });
    // A tolerance needs distances, and so the index.
    const [bare, told] = [AutoMovieGeometryLoftAssembly.prepareNet(part(1)), AutoMovieGeometryLoftAssembly.prepareNet(part(1), undefined, 1)];
    for (const key of ["positions", "indices", "charts"] as const) assert.deepEqual(told.mesh[key], bare.mesh[key]);
    const light = AutoMovieGeometryLoftAssembly.carry(bare.net, part(1.2));
    const full = AutoMovieGeometryLoftAssembly.carry(told.net, part(1.2), undefined, undefined, 1);
    assert.equal(light.incompatible, null);
    assert.equal(full.incompatible, null);
    assert.equal(full.faces!.within, 1);
    // Each lands within a hundredth of the detail.
    light.positions.forEach((v, i) => assert.ok(Math.abs(v - full.positions[i]!) <= 0.02, `${draw.name}: coordinate ${i}`));
    assert.deepEqual([light.turned.count, light.lost, light.added], [full.turned.count, full.lost, full.added]);
  }
});

test("a tolerance of the faces has to be positive and to have an end", () => {
  const tree: AutoMovieGeometryLoftAssembly.INode = twins(6, 10, 7);
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(tree);
  for (const tolerance of [-1, 0, Infinity])
    for (const ask of [
      () => AutoMovieGeometryLoftAssembly.mesh(tree, undefined, tolerance), () => AutoMovieGeometryLoftAssembly.prepareNet(tree, undefined, tolerance),
      () => AutoMovieGeometryLoftAssembly.carry(net, tree, undefined, undefined, tolerance),
    ]) assert.throws(ask, RangeError);
});

test("the faces of a joined body that are not open lie within the tolerance of it, across a plane anywhere", () => {
  const [depth, radius, detail]: [number, number, number] = [6, 10, 1.5];
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([1, 3, 2 + depth], radius, 11);
  const tree: AutoMovieGeometryLoftAssembly.INode = { type: "union", radius: 0, children: [
    { type: "part", name: "front", sketch }, { type: "part", name: "back", sketch, places: [AutoMovieGeometryLoftAssembly.reflection(LEVEL)] },
  ] };
  const plain: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(tree, LEVEL);
  assert.equal(plain.faces, undefined);
  const { faces, positions: p, indices } = AutoMovieGeometryLoftAssembly.mesh(tree, LEVEL, detail);
  // The question changes nothing of the mesh.
  assert.deepEqual([p, indices], [plain.positions, plain.indices]);
  assert.equal(faces!.within, detail);
  /** Distance from the two balls. A place inside of both has the deeper one. */
  const read = (x: number, y: number, z: number): number => Math.min(...[1, -1].map((side) => {
    const [a, b, c]: [number, number, number] = [x - 1, y - 3, z - 2 - side * depth];
    return Math.sqrt(a * a + b * b + c * c) - radius;
  }));
  // The cubic through eleven sketches misses its ball by less than the bow of one step, and a reading the cubic by a detail.
  const miss: number = detail + radius * (Math.PI / 12) * (Math.PI / 12) / 8;
  let beyond: number = 0;
  for (let k: number = 0; k < indices.length; k += 3) for (const [u, v] of [[1 / 3, 1 / 3], [1 / 2, 1 / 2], [1 / 2, 0], [0, 1 / 2]] as const) {
    const [x, y, z]: number[] = [0, 1, 2].map((a) =>
      (1 - u - v) * p[3 * indices[k]! + a]! + u * p[3 * indices[k + 1]! + a]! + v * p[3 * indices[k + 2]! + a]!);
    if (Math.abs(read(x!, y!, z!)) > detail + miss) ++beyond;
  }
  assert.ok(beyond <= 4 * faces!.open.count);
  // The place told is where the body stands, and what was read there is its distance.
  const { at, distance } = faces!.farthest;
  assert.ok(Math.abs(Math.abs(read(...at!)) - distance) <= miss);
  // Curved faces cannot keep a hundredth of a detail.
  assert.ok(AutoMovieGeometryLoftAssembly.mesh(tree, LEVEL, detail / 100).faces!.open.count > 0);
});

test("two joined balls that are carried apart miss the caps that faced each other", () => {
  const [depth, radius, detail]: [number, number, number] = [13, 10, 1.5];
  const { net, mesh } = AutoMovieGeometryLoftAssembly.prepareNet(twins(6, radius, 11), LEVEL, detail);
  assert.deepEqual(mesh.faces!.missed, { count: 0, at: null });
  const apart = AutoMovieGeometryLoftAssembly.carry(net, twins(depth, radius, 11), LEVEL, undefined, detail);
  assert.equal(apart.incompatible, null);
  const { count, at } = apart.faces!.missed;
  assert.ok(count > 0);
  // The place stands on one of the balls as they are drawn, on the side of the plane.
  const side: number = at![2] > 2 ? 1 : -1;
  const [x, y, z]: [number, number, number] = [at![0] - 1, at![1] - 3, at![2] - 2 - side * depth];
  assert.ok(Math.abs(Math.sqrt(x * x + y * y + z * z) - radius) <= detail, `${at}`);
  assert.ok(side * z < 0);
});

test("a repeated placement is not a new join and a second same-name placement still can be", () => {
  const original: AutoMovieGeometryLoftAssembly.IPart = { type: "part", name: "shell", sketch: ball([0, 0, 0], 7, 6) };
  const repeat: AutoMovieGeometryLoftAssembly.INode = { type: "union", radius: 0, children: [original, original] };
  const { net } = AutoMovieGeometryLoftAssembly.prepareNet(repeat);
  assert.ok(net.count > 0);
  assert.deepEqual([...net.placements], [0, 0]);
  assert.deepEqual(net.parts, ["shell", "shell"]);
  const same = AutoMovieGeometryLoftAssembly.carry(net, repeat);
  assert.equal(same.incompatible, null);
  assert.deepEqual(same.added, []);
  assert.deepEqual(same.lost, []);

  const place = (x: number): AutoMovieGeometryLoftAssembly.INode => ({
    type: "union", radius: 0,
    children: [original, {
      ...original,
      places: [{ origin: [x, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }],
    }],
  });
  const moved = AutoMovieGeometryLoftAssembly.carry(net, place(8));
  assert.equal(moved.incompatible, null);
  assert.deepEqual(moved.added, [["shell", "shell"]]);
  const separate = AutoMovieGeometryLoftAssembly.prepareNet(place(24)).net;
  assert.deepEqual([...separate.placements], [0, 1]);
  const collapsed = AutoMovieGeometryLoftAssembly.carry(separate, repeat);
  assert.equal(collapsed.incompatible, null);
  assert.deepEqual(collapsed.added, [["shell", "shell"]]);
});
