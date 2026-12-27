import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { prepareGroundImprint } from "./prepareGroundImprint";

const material: AutoMovieGeometryGroundImprint.IMaterial = {
  compliance: 0.125, depth: 0.5, compression: 1, repose: 45, spacing: 1, deviation: 0.001,
};
/** A flat square over the lattice points from (x, z) to (x + 1, z + 1). */
const square = (x: number, z: number, y: number = 0): AutoMovieGeometryGroundImprint.ISurface => ({
  positions: [x - 0.25, y, z - 0.25, x + 1.25, y, z - 0.25, x + 1.25, y, z + 1.25, x - 0.25, y, z + 1.25],
  indices: [0, 1, 2, 0, 2, 3],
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
