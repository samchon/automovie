import { AutoMovieGeometryGarment, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";

test("32 transverse cuts own one physical seam and use the upper band at a shared ring", (): void => {
  // Every band has a separate closing display vertex. Only its physical
  // labels join that seam. The first and last bands have no opposite cap.
  const positions: number[] = [];
  const indices: number[] = [];
  const vertices: (number | null)[] = [];
  const sources = Array.from({ length: 33 }, (_, id) => ({ domain: "trunk", id }));
  const sides = 16;
  const stride = sides + 1;
  for (let row = 0; row <= 32; ++row) {
    for (let j = 0; j <= sides; ++j) {
      const phi = 2 * Math.PI * (j % sides) / sides;
      const radius = 1 + row / 64;
      positions.push(radius * AutoMovieGeometryMath.cos(phi), row, radius * AutoMovieGeometryMath.sin(phi));
      vertices.push(j === 0 || j === sides ? row : null);
      if (row === 32 || j === sides) continue;
      const i = row * stride + j;
      indices.push(i, i + stride, i + 1, i + 1, i + stride, i + stride + 1);
    }
  }
  let reads = 0;
  const wearer = {
    positions, indices, joints: {}, physicalVertices: { sources, vertices },
    accepts: (): boolean => { ++reads; return true; },
  };
  const cut = AutoMovieGeometryGarment.prepareGarmentSection(wearer);
  const at = (y: number) => ({ x: 0, y, z: 0 });
  const candidates = AutoMovieGeometryGarment.prepareGarmentSectionRanges(
    Float64Array.from(positions), Uint32Array.from(indices),
  );
  let inspected = 0;
  for (let row = 31; row >= 0; --row) {
    for (const [start, stop] of candidates(at(1), (_, y) => y - row, (low, high) => low <= 0 && high > 0))
      inspected += (stop - start) / 3;
    const result = cut(at(row));
    assert.ok(result.success);
    const { points, edges, frontLeft } = result.value;
    assert.equal(points.length, sides);
    assert.equal(new Set(edges.map(([a]) => a)).size, sides);
    for (const [a, b] of edges) {
      assert.equal(a, b);
      assert.equal(Math.floor(a / stride), row);
      assert.notEqual(a % stride, sides);
    }
    const expected = sides / 2 * (1 + row / 64) * AutoMovieGeometryMath.sin(Math.PI / sides);
    assert.ok(Math.abs(frontLeft - expected) < 1e-12);
  }
  assert.equal(reads, vertices.length);
  assert.equal(inspected, indices.length / 3);
  assert.equal(cut(at(32)).success, false);
  const before = cut(at(15.5));
  assert.ok(before.success);
  assert.deepEqual(before, AutoMovieGeometryGarment.prepareGarmentSection(wearer)(at(15.5)));
  before.value.left.x = 42;
  vertices[16 * stride + sides] = null;
  assert.equal(AutoMovieGeometryGarment.prepareGarmentSection(wearer)(at(15.5)).success, false);
  vertices[16 * stride + sides] = 16;
  positions[3 * (16 * stride + sides)]! += 0.01;
  assert.equal(AutoMovieGeometryGarment.prepareGarmentSection(wearer)(at(15.5)).success, false);
  positions.fill(0);
  indices.fill(0);
  const retained = cut(at(15.5));
  assert.ok(retained.success);
  assert.equal(retained.value.left.x, 1);
  assert.deepEqual(retained.value.points, before.value.points);
});

test("neighbouring heights keep every cut edge across a ring and still reject crossings", (): void => {
  const prism = (corners: readonly (readonly [number, number])[], reverse: boolean = false): IAutoMovieGarmentWearer => {
    const positions: number[] = [];
    const indices: number[] = [];
    const count: number = corners.length;
    for (const y of [0, 1, 2])
      for (const [x, z] of corners) {
        const a: number = positions.length / 3;
        positions.push(x, y, z);
        if (y === 2) continue;
        const b: number = y * count + (a + 1) % count;
        if (reverse) indices.push(a, a + count, b + count, a, b + count, b);
        else indices.push(a, a + count, b, b, a + count, b + count);
      }
    return { positions, indices, joints: {} };
  };
  const box = prism([[-1, -2], [2, -2], [2, 3], [-1, 3]]);
  const read = AutoMovieGeometryGarment.prepareGarmentSection(box);
  const diamond = prism([[-0.3, 0], [0, -0.4], [0.3, 0], [0, 0.4]], true);
  const crossed = prism([[-1, -2], [2, 3], [2, -2], [-1, 3]]);
  const touching = prism([[-2, -2], [2, -2], [2, 3], [1, -2], [-2, 3]]);
  for (const y of [1 - Number.EPSILON / 2, 1, 1 + Number.EPSILON]) {
    const center = { x: 0, y, z: 0 };
    const result = read(center);
    assert.ok(result.success, JSON.stringify(result));
    const { points, edges, frontLeft, frontRight, backLeft, backRight } = result.value;
    assert.equal(points.length, y === 1 ? 4 : 8);
    assert.equal(edges.length, points.length);
    for (const [a, b] of edges) {
      assert.equal(Math.floor(a / 4), Math.floor(y));
      assert.equal(Math.floor(b / 4), Math.ceil(y));
    }
    for (const [i, value] of [frontLeft, frontRight, backLeft, backRight].entries())
      assert.ok(Math.abs(value - [5, 4, 4, 3][i]!) < 1e-12);
    for (const shape of [box, diamond]) {
      const measure = AutoMovieHumanGarmentWearer.section(shape, center);
      assert.ok(measure.success, JSON.stringify(measure));
      const arc = measure.value;
      const expected: number[] = shape === box ? [5, 4, 4, 3] : [0.5, 0.5, 0.5, 0.5];
      for (const [i, value] of [arc.frontLeft, arc.frontRight, arc.backLeft, arc.backRight].entries())
        assert.ok(Math.abs(value - expected[i]!) < 1e-12);
    }
    for (const shape of [crossed, touching]) {
      const failure = AutoMovieHumanGarmentWearer.section(shape, center);
      assert.ok(!failure.success);
      assert.match(failure.errors[0]!.reason, /crosses itself/);
    }
  }
});

test("a transverse cut carries ordered physical edges and asymmetric arcs into the wearer's frame", (): void => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0, 2])
    for (const [x, z] of [[-1, -2], [2, -2], [2, 3], [-1, 3]] as const)
      positions.push(x, y, z);
  for (let a = 0; a < 4; ++a) {
    const b: number = (a + 1) % 4;
    indices.push(a, a + 4, b, b, a + 4, b + 4);
  }
  const center = { x: 0, y: 1, z: 0 };
  const wearer = { positions, indices, joints: {} };
  for (const index of [3, 4, 5]) {
    const broken = indices.slice();
    broken[index] = positions.length / 3;
    const result = AutoMovieGeometryGarment.prepareGarmentSection({ ...wearer, indices: broken, accepts: () => false })(center);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "indices");
    assert.equal(result.errors[0]!.value, index);
  }
  const measured = AutoMovieGeometryGarment.prepareGarmentSection(wearer)(center);
  assert.ok(measured.success);
  const section = measured.value;
  assert.deepEqual([section.frontLeft, section.frontRight, section.backLeft, section.backRight], [5, 4, 4, 3]);
  assert.deepEqual(section.left, { x: 1, y: 0, z: 0 });
  assert.deepEqual(section.front, { x: -0, y: 0, z: 1 });
  assert.deepEqual(section.up, { x: 0, y: 1, z: 0 });
  assert.equal(section.points.length, 8);
  assert.equal(section.edges.length, section.points.length);
  let signed: number = 0;
  for (const [i, p] of section.points.entries()) {
    const [a, b] = section.edges[i]!;
    assert.ok(positions[3 * a + 1]! < center.y && positions[3 * b + 1]! > center.y);
    assert.equal(p.x, (positions[3 * a]! + positions[3 * b]!) / 2);
    assert.equal(p.y, (positions[3 * a + 2]! + positions[3 * b + 2]!) / 2);
    const q = section.points[(i + 1) % section.points.length]!;
    signed += (p.y + q.y) * (p.x - q.x);
  }
  assert.equal(Math.abs(signed), 30);
  assert.equal(section.winding, signed > 0 ? "ccw" : "cw");
  assert.equal(AutoMovieGeometryGarment.prepareGarmentSection({ ...wearer, indices: indices.slice(3) })(center).success, false);
  // A second limb at the same level leaves the section round the centre as it was.
  const both = {
    joints: {},
    positions: [...positions, ...positions.map((value, i) => i % 3 === 0 ? value + 10 : value)],
    indices: [...indices.map((i) => i + 8), ...indices],
  };
  assert.deepEqual(AutoMovieGeometryGarment.prepareGarmentSection(both)(center), measured);
  // The loop about the centre is intact in all three refusals. Removing
  // a face and excluding it by its third vertex leave the same open edge.
  for (const [input, rows, degree, omitted] of [
    [{ ...both, accepts: (row: number) => row !== 12 }, "9, 13", 1, 1],
    [{ ...both, indices: both.indices.slice(6) }, "9, 13", 1, 0],
    [{ ...both, indices: [...both.indices, 8, 12, 9] }, "8, 12", 3, 0],
  ] as const) {
    const open = AutoMovieGeometryGarment.prepareGarmentSection(input)(center);
    assert.ok(!open.success);
    assert.equal(open.errors[0]!.reason,
      "Missing, branching or open skin section. Centre (0, 1, 0) m. " +
      `First break at rows ${rows} with signed heights -1, 1 m, ` +
      `degree ${degree}, excluded incident triangles ${omitted}.`);
  }
  const above = AutoMovieGeometryGarment.prepareGarmentSection(both)({ ...center, y: 3 });
  assert.ok(!above.success);
  assert.match(above.errors[0]!.reason, /No selected segment at centre \(0, 3, 0\) m/u);
  const beside = AutoMovieGeometryGarment.prepareGarmentSection(both)({ ...center, x: 10 });
  assert.ok(beside.success);
  assert.deepEqual(beside.value.points, section.points);
  assert.equal(AutoMovieGeometryGarment.prepareGarmentSection(both)({ ...center, x: 5 }).success, false);
  // Two shells round one centre leave the section undecided.
  const nested = { ...both, positions: [...positions, ...positions.map((value, i) => i % 3 === 1 ? value : value / 2)] };
  assert.equal(AutoMovieGeometryGarment.prepareGarmentSection(nested)(center).success, false);
});
