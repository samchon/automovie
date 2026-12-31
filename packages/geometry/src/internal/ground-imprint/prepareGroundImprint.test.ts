import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { prepareGroundImprint } from "./prepareGroundImprint";

const material: AutoMovieGeometryGroundImprint.IMaterial = {
  compliance: 0.125, depth: 0.5, compression: 1, repose: 45, spacing: 1, deviation: 0.001,
};
/** A flat square over the lattice points from (x, z) to (x + 1, z + 1). */
const square = (x: number, z: number, y: number = 0): AutoMovieGeometryGroundImprint.ISurface => ({
  positions: [x - 0.25, y, z - 0.25, x + 1.25, y, z - 0.25, x + 1.25, y, z + 1.25, x - 0.25, y, z + 1.25],
  indices: [0, 1, 2, 0, 2, 3],
});

test("separated prints retain only local extents and replay without contact callbacks", () => {
  for (const n of [8, 16]) {
    let poses: number = 0;
    let columns: number = 0;
    let ends: number = 0;
    let end: number = 3;
    const ground = { height: AutoMovieGeometrySpace.groundFunction(() => { ++columns; return 0; }) };
    const contacts = Array.from({ length: n }, (_, i) => ({
      start: 1, get end() { ++ends; return end; }, load: 8,
      surface: () => { ++poses; return square(i * 32, 0); },
    }));
    const props = { ground, contacts, material: { ...material, repose: 90 } };
    const result = AutoMovieGeometryGroundImprint.prepare(props);
    assert.ok(result.success);
    assert.equal(result.warnings, undefined);
    assert.equal(poses, 3 * n);
    assert.equal(columns, 4 * n);
    const before: number = ends;
    const bounds = result.value.affected!.bounds;
    assert.equal(bounds.length, n);
    assert.equal(bounds.reduce((total, b) =>
      total + (b.maxX - b.minX + 1) * (b.maxZ - b.minZ + 1), 0), 4 * n);
    end = 2;
    for (const i of [n - 1, 0, n / 2, n - 1]) {
      const sink = result.value.sunk(i);
      assert.deepEqual([3, 0, 1, 2.5].map(sink), [0, 0, 0.25, 0.25]);
      assert.equal(result.value.at(2.5).height(32 * i, 0), -0.25);
    }
    assert.equal(poses, 3 * n);
    assert.equal(ends, before);
    assert.equal(columns, 4 * n + 4);
    columns = 0;
    const read = result.value.at(1);
    let moved: number = 0;
    for (let x: number = 0; x <= (n - 1) * 32 + 1; ++x)
      for (const z of [0, 1]) if (read.height(x, z) < 0) ++moved;
    assert.equal(moved, 4 * n);
    assert.ok(columns > 4 * n);
    const edited = AutoMovieGeometryGroundImprint.prepare(props);
    assert.ok(edited.success);
    assert.equal(edited.value.sunk(0)(2.5), 0);
    end = 3;
    const restored = AutoMovieGeometryGroundImprint.prepare(props);
    assert.ok(restored.success);
    assert.deepEqual(restored.value.prints, result.value.prints);
    assert.equal(restored.value.sunk(0)(2.5), 0.25);
  }
});

test("a loaded square keeps its pressure and upward normal across extreme lattice scales", () => {
  for (const spacing of [1e-200, 1, 1e200]) {
    const base = square(0, 0);
    const surface = { positions: Array.from(base.positions, (v) => v * spacing), indices: base.indices };
    const result = AutoMovieGeometryGroundImprint.prepare({
      ground: { height: AutoMovieGeometrySpace.groundFunction(0), normal: () => ({ x: 0, y: 1, z: 0 }) },
      material: { ...material, spacing, compliance: spacing, repose: 90 },
      contacts: [{ start: 0, end: 1, load: spacing, surface: () => surface }],
    });
    assert.ok(result.success);
    assert.equal(result.warnings, undefined);
    assert.equal(result.value.sunk(0)(0.5), 0.25);
    const sample = result.value.at(0).sample!(spacing, 0);
    assert.equal(sample.height, -0.25);
    assert.ok(sample.normal && sample.normal.y > 0);
    const { x, y, z } = sample.normal;
    assert.ok(Math.abs(x * x + y * y + z * z - 1) <= 4 * Number.EPSILON);
    assert.ok(Math.abs(x * spacing + y / 4) <= Number.EPSILON);
  }
});

test("a released one-column depression conserves volume up to the repose edge", () => {
  for (const spacing of [0.5, 0.25]) {
    const r: number = spacing / 4;
    const result = AutoMovieGeometryGroundImprint.prepare({
      ground: { height: () => 0 }, material: { ...material, spacing },
      contacts: [{ start: 1, end: 2, surface: () => ({
        positions: [-r, -0.5, -r, r, -0.5, -r, 0, -0.5, r], indices: [0, 1, 2],
      }) }],
    });
    assert.ok(result.success);
    assert.equal(result.warnings, undefined);
    const read = result.value.at(2).height;
    const side: number = -read(spacing, 0);
    const middle: number = -read(0, 0);
    assert.equal(result.value.at(1).height(0, 0), -0.5);
    assert.ok(Math.abs(middle + 4 * side - 0.5) < 1e-14);
    assert.ok(Math.abs(middle - side - spacing / Math.SQRT2) <= material.deviation);
    assert.equal(read(spacing, spacing), 0);
  }
});

test("prepareGroundImprint leaves out a contact it cannot read and presses the rest", () => {
  const result = prepareGroundImprint({
    ground: { height: (): number => 1 },
    material,
    contacts: [
      { start: 2, end: 1, load: 4, surface: () => square(0, 0, 1) },
      { start: 1, end: 2, load: -4, surface: () => square(0, 0, 1) },
      { start: 1, end: 2, load: 8, surface: () => square(0, 0, 1) },
      { start: 1, end: 2, load: 8, surface: () => ({ positions: [5.1, 1, 5.1, 5.2, 1, 5.1, 5.1, 1, 5.2], indices: [0, 1, 2] }) },
    ],
  });
  assert.ok(result.success);
  assert.deepEqual(result.warnings!.map(({ path }) => path), ["$input.contacts[0].end", "$input.contacts[1].load", "$input.contacts[3].surface"]);
  assert.deepEqual(result.value.prints, [{ contact: 2, time: 1, depth: 0.25 }]);
  assert.deepEqual(result.value.affected, {
    spacing: 1,
    bounds: [{ minX: 0, maxX: 1, minZ: 0, maxZ: 1 }],
  });
  assert.equal(result.value.at(1).height(1, 1), 0.75);
});

test("prepareGroundImprint names every number of a material that no ground has", () => {
  const result = prepareGroundImprint({
    ground: { height: (): number => 0 },
    material: { compliance: -1, depth: -1, compression: 2, repose: 0, spacing: 0, deviation: 0 },
    contacts: [],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }) => path), ["compliance", "depth", "compression", "repose", "spacing", "deviation"].map((name) => `$input.material.${name}`));
});

test("prepareGroundImprint stands a load or a pose that goes too deep on firm ground", () => {
  const contacts: AutoMovieGeometryGroundImprint.IContact[] = [
    { start: 0, end: 1, load: 64, surface: () => square(0, 0, 0) },
    { start: 0, end: 1, surface: () => square(5, 0, -3) },
  ];
  const result = prepareGroundImprint({ ground: { height: (): number => 0 }, material, contacts });
  assert.ok(result.success);
  assert.deepEqual(result.warnings!.map(({ path }) => path), ["$input.contacts[0].load", "$input.contacts[1].surface"]);
  assert.equal(result.value.at(0).height(0, 0), -0.5);
  assert.equal(result.value.at(0).height(5, 0), -0.5);
  assert.equal(result.value.sunk(0)(0.5), 0.5);
  assert.equal(result.value.sunk(1)(0.5), 0);
});

test("a raised rim and the slide on release both belong to the displaced columns", () => {
  const pressed = prepareGroundImprint({
    ground: { height: () => 0 },
    material: { ...material, spacing: 0.25, compression: 0 },
    contacts: [-4, 4].map((x, i) => ({
      start: 2 * i + 1, end: 2 * i + 2,
      surface: () => ({
        positions: [
          x / 4 - 0.1, -0.25, -0.35, x / 4 + 0.1, -0.25, -0.35,
          x / 4 + 0.1, -0.25, -0.15, x / 4 - 0.1, -0.25, -0.15,
        ],
        indices: [0, 1, 2, 0, 2, 3],
      }),
    })),
  });
  assert.ok(pressed.success);
  assert.deepEqual(pressed.value.prints.map(({ time }) => time), [1, 2, 3, 4]);
  for (const [i, time] of [1, 2, 3, 4].entries()) {
    const centre = time <= 2 ? -4 : 4;
    assert.deepEqual(pressed.value.affected!.bounds[i], {
      minX: centre - 1, maxX: centre + 1, minZ: -2, maxZ: 0,
    });
    const before = pressed.value.at(time - 1), after = pressed.value.at(time);
    for (let x = -6; x <= 6; ++x) for (let z = -3; z <= 1; ++z) {
      const from = before.height(x / 4, z / 4), to = after.height(x / 4, z / 4);
      const distance = Math.abs(x - centre) + Math.abs(z + 1);
      if (distance > 1) assert.equal(to, from);
      else if (time % 2) assert.equal(to, distance === 0 ? -0.25 : 0.0625);
      else assert.ok(distance === 0 ? to > from : to < from);
    }
  }
});

test("prepareGroundImprint stops with a warning when sub-ulp slide cannot reach deviation", () => {
  const y: number = 1 - Math.pow(2, -53);
  const result = prepareGroundImprint({
    ground: { height: (): number => 1 },
    material: {
      compliance: 0, depth: 1, compression: 1, repose: 1e-15, spacing: 1, deviation: 1e-18,
    },
    contacts: [{
      start: 0,
      end: 1,
      surface: () => ({ positions: [0, y, 0, 0.5, y, 0, 0, y, 0.5], indices: [0, 1, 2] }),
    }],
  });
  assert.ok(result.success);
  assert.ok(
    (result.warnings ?? []).some((w) => w.path === "$input.material.deviation"),
    `expected unresolved deviation warning, got ${JSON.stringify(result.warnings)}`,
  );
  // Control: resolvable large step settles without an unresolved deviation warning.
  const settled = prepareGroundImprint({
    ground: { height: (): number => 1 },
    material: {
      compliance: 0, depth: 1, compression: 1, repose: 30, spacing: 1, deviation: 0.01,
    },
    contacts: [{
      start: 0,
      end: 1,
      surface: () => ({ positions: [0, 0.2, 0, 0.5, 0.2, 0, 0, 0.2, 0.5], indices: [0, 1, 2] }),
    }],
  });
  assert.ok(settled.success);
  assert.equal((settled.warnings ?? []).some((w) => w.path === "$input.material.deviation"), false);
});

test("a surface beyond the safe lattice ends the preparation before a later contact is posed", () => {
  let later: number = 0;
  const near: AutoMovieGeometryGroundImprint.IContact = { start: 0, end: 0.5, load: 8, surface: () => square(0, 0) };
  // Wide enough that its area does not round to zero so far from the origin.
  const far: AutoMovieGeometryGroundImprint.IContact = {
    start: 1, end: 1, load: 8,
    surface: () => ({ positions: [1e17, 0, 0, 1e17 + 64, 0, 0, 1e17, 0, 1], indices: [0, 1, 2] }),
  };
  const last: AutoMovieGeometryGroundImprint.IContact = {
    start: 2, end: 3, load: 8, surface: () => { ++later; return square(8, 0); },
  };
  const prepare = (contacts: readonly AutoMovieGeometryGroundImprint.IContact[]) =>
    prepareGroundImprint({ ground: { height: (): number => 0 }, material, contacts: [...contacts] });
  const failed = prepare([near, far, last]);
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map(({ path, value }) => [path, value]), [["$input.contacts[1].surface", 1]]);
  assert.equal(later, 0);
  // Without the failure the same contact is posed and leaves its print.
  const pressed = prepare([near, last]);
  assert.ok(pressed.success);
  assert.ok(later > 0);
  assert.deepEqual(pressed.value.prints.map(({ time }) => time), [0, 2]);
});

test("prepareGroundImprint merges interleaved and coincident contacts in stable order (MX37/MX39)", () => {
  const result = prepareGroundImprint({
    ground: { height: (): number => 1 },
    material: { ...material, spacing: 1 },
    contacts: [
      { start: 0, end: 2, load: 4, surface: (t) => square(t * 2, 0, 1) },
      { start: 0, end: 1, load: 8, surface: () => square(10, 0, 1) },
      { start: 1, end: 2, load: 8, surface: () => square(20, 0, 1) },
    ],
  });
  assert.ok(result.success);
  const times = result.value.prints.map((p) => p.time);
  assert.ok(times.every((t, i) => i === 0 || t >= times[i - 1]!));
  // At t=0 contact 0 precedes contact 1.
  const atZero = result.value.prints.filter((p) => p.time === 0).map((p) => p.contact);
  assert.deepEqual(atZero, [0, 1]);
  assert.equal(result.value.at(1).height(10, 0), 0.75);
  assert.equal(result.value.at(2).height(20, 0), 0.75);
});
