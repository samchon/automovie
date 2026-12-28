import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftAssembly as Assembly } from "./AutoMovieGeometryLoftAssembly";

const { cos, sin } = AutoMovieGeometryMath;

/** A plane that is not the one at x = 0, and does not pass through the origin. */
const LEVEL: Assembly.IPlane = { point: [5, -7, 2], normal: [0, 0, 3] };

/** A ball of so many sketches, whose places on the scale from pole to pole do not depend on their number. */
const ball = ([x, y, z]: AutoMovieVector3Tuple, radius: number, count: number): Assembly.ISketch => {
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
const twins = (depth: number, radius: number, count: number): Assembly.INode => {
  const sketch: Assembly.ISketch = ball([1, 3, 2 + depth], radius, count);
  return { type: "union", radius: 1, children: [
    { type: "part", name: "front", sketch }, { type: "part", name: "back", sketch, places: [Assembly.reflection(LEVEL)] },
  ] };
};

test("a net is carried to parts of another size with another number of sketches, across a plane anywhere", () => {
  const { net, mesh } = Assembly.prepareNet(twins(6, 10, 7), LEVEL);
  const [depth, radius] = [7, 12];
  let visits = 0;
  const carried = Assembly.carry(net, twins(depth, radius, 11), LEVEL, {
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
  const { net } = Assembly.prepareNet(twins(6, 10, 7));
  const carried = Assembly.carry(net, twins(13, 10, 7));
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
  const { net, mesh } = Assembly.prepareNet(twins(12, 10, 7));
  const apart = Assembly.carry(net, twins(22, 10, 7));
  const met = Assembly.carry(net, twins(6, 10, 7), undefined, { cut: mesh.positions });
  assert.equal(apart.incompatible, null);
  assert.equal(met.incompatible, null);
  assert.deepEqual(apart.added, []);
  assert.deepEqual(apart.addedWitnesses, []);
  assert.deepEqual(met.added, [["front", "back"]]);
  assert.equal(met.addedWitnesses.length, 1);
  const hit: Assembly.IAddedJoin = met.addedWitnesses[0]!;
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
  const sketch: Assembly.ISketch = ball([0, 0, 0], 10, 7);
  const origin: [number, number, number] = [24, 0, 0];
  const tree: Assembly.INode = { type: "union", radius: 1, children: [
    { type: "part", name: "left", sketch },
    { type: "part", name: "right", sketch, places: [{ origin, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }] },
  ] };
  const { net } = Assembly.prepareNet(tree);
  // The two skins are four units apart. Their incident triangles
  // can reach into the search band without any change to the join.
  const unchanged = Assembly.carry(net, tree);
  assert.equal(unchanged.incompatible, null);
  assert.deepEqual(unchanged.added, []);
  origin[0] = 12;
  const moved = Assembly.carry(net, tree);
  assert.equal(moved.incompatible, null);
  assert.deepEqual(moved.added, [["left", "right"]]);
});

test("a changed tree, frame or winding is refused before reading saved vertices", () => {
  const sketch = ball([0, 0, 0], 6, 6);
  const part: Assembly.IPart = { type: "part", name: "one", sketch };
  const { net } = Assembly.prepareNet(part);
  const unread: Assembly.INet = {
    ...net,
    get near(): Int32Array { throw new Error("read a stale neighbourhood"); },
    get indices(): Uint32Array { throw new Error("read stale faces"); },
  };
  for (const changed of [
    Assembly.carry(unread, twins(3, 6, 6)),
    Assembly.carry(unread, { ...part, name: "two" }),
    Assembly.carry(unread, part, LEVEL),
    Assembly.carry(unread, { ...part, places: [Assembly.reflection(LEVEL)] }),
    Assembly.carry(unread, { ...part, sketch: { ...sketch, rows: sketch.rows.map((row) => [...row].reverse()) } }),
  ]) {
    assert.ok(changed.incompatible?.length);
    assert.equal("positions" in changed, false);
  }
});

test("a named turn requires the same landmark, column and chart address", () => {
  const part = (count: number, row: number, column: number, landmark?: string): Assembly.IPart => ({
    type: "part", name: "one",
    sketch: { ...ball([0, 0, 0], 6, count), turns: [{ row, points: [column], ...(landmark ? { landmark } : {}) }] },
  });
  const { net } = Assembly.prepareNet(part(7, 3, 4, "bend"));
  assert.equal(Assembly.carry(net, part(9, 4, 4, "bend")).incompatible, null);
  for (const changed of [
    part(9, 4, 4), part(9, 4, 4, "joint"), part(9, 4, 5, "bend"), part(9, 3, 4, "bend"),
  ]) assert.ok(Assembly.carry(net, changed).incompatible?.length);
});

test("a resized ball keeps outward faces and publishes the landed chart", () => {
  const original: Assembly.IPart = { type: "part", name: "one", sketch: ball([0, 0, 0], 7, 7) };
  const { net } = Assembly.prepareNet(original);
  const sketch = ball([0, 0, 0], 8, 9);
  const changed = Assembly.carry(net, { ...original, sketch });
  assert.equal(changed.incompatible, null);
  const { positions, charts, residual, turned } = changed;
  assert.equal(turned.count, 0);
  assert.ok(residual.distance >= 0 && residual.distance <= 0.01 * sketch.detail);
  assert.equal(charts.length, 2 * net.owners.length);
  const samples = Assembly.sample(sketch, charts);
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

test("a repeated placement is not a new join and a second same-name placement still can be", () => {
  const original: Assembly.IPart = { type: "part", name: "shell", sketch: ball([0, 0, 0], 7, 6) };
  const repeat: Assembly.INode = { type: "union", radius: 0, children: [original, original] };
  const { net } = Assembly.prepareNet(repeat);
  assert.ok(net.count > 0);
  assert.deepEqual([...net.placements], [0, 0]);
  assert.deepEqual(net.parts, ["shell", "shell"]);
  const same = Assembly.carry(net, repeat);
  assert.equal(same.incompatible, null);
  assert.deepEqual(same.added, []);
  assert.deepEqual(same.lost, []);

  const place = (x: number): Assembly.INode => ({
    type: "union", radius: 0,
    children: [original, {
      ...original,
      places: [{ origin: [x, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }],
    }],
  });
  const moved = Assembly.carry(net, place(8));
  assert.equal(moved.incompatible, null);
  assert.deepEqual(moved.added, [["shell", "shell"]]);
  const separate = Assembly.prepareNet(place(24)).net;
  assert.deepEqual([...separate.placements], [0, 1]);
  const collapsed = Assembly.carry(separate, repeat);
  assert.equal(collapsed.incompatible, null);
  assert.deepEqual(collapsed.added, [["shell", "shell"]]);
});
