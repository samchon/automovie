import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { archetypeBoxCorners } from "../test/archetypes/archetypeBoxCorners";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { ofConvexCellArchetype } from "../path-clearance/ofConvexCellArchetype";
import { MASS_BASIS } from "./MASS_BASIS";
import { aboutMassArchetype } from "./aboutMassArchetype";
import { ofMassArchetype } from "./ofMassArchetype";
import { principalArchetypeAxes } from "./principalArchetypeAxes";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const COMPONENTS: (keyof AutoMovieArchetypeMass.IInertia)[] = ["xx", "yy", "zz", "xy", "xz", "yz"];

test("the shared identity basis preserves all signed-zero rotation inputs", (): void => {
  for (const x of [0, -0])
    for (const y of [0, -0])
      for (const z of [0, -0])
        assert.deepEqual(principalArchetypeAxes({ x, y, z, w: 1 }), MASS_BASIS);
});

test("a live part's orientation is consumed before the next part changes it", (): void => {
  const shape: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 2, depth: 3 };
  const first: IAutoMovieModelPart = part("first", shape, ORIGIN);
  const second: IAutoMovieModelPart = part("second", shape, ORIGIN);
  const expected: AutoMovieArchetypeMass.IProperties = ofMassArchetype([first, second], 12);
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  first.transform!.rotation = rotation;
  const live: IAutoMovieModelPart = {
    ...second,
    get geometry(): IAutoMovieModelPart["geometry"] {
      rotation.z = Math.SQRT1_2;
      rotation.w = Math.SQRT1_2;
      return second.geometry;
    },
  };
  assert.deepEqual(ofMassArchetype([first, live], 12), expected);
  assert.equal(rotation.z, Math.SQRT1_2);
});

test("centres a box and gives its textbook principal moments", (): void => {
  // m (b^2 + c^2) / 12 for 12 kg over 0.2 by 0.4 by 0.6 m.
  const box: AutoMovieArchetypeMass.IProperties = ofMassArchetype(
    [part("box", { type: "box", width: 0.2, height: 0.4, depth: 0.6 }, { x: 1, y: 2, z: 3 })],
    12,
  );
  near(box.centerOfMass, { x: 1, y: 2, z: 3 });
  tensor(box, 12, { xx: 0.52 / 12, yy: 0.4 / 12, zz: 0.2 / 12, xy: 0, xz: 0, yz: 0 });
});

test("adds each ball's own moment and its parallel-axis term", (): void => {
  // Two 2 kg balls of 0.1 m radius a metre apart: 2/5 m r^2 each, plus m (0.5)^2 about Y.
  const sphere: IAutoMoviePrimitiveShape = { type: "sphere", radius: 0.1 };
  const pair = ofMassArchetype([part("a", sphere, { x: -0.5, y: 0, z: 0 }), part("b", sphere, { x: 0.5, y: 0, z: 0 })], 4);
  const own: number = 0.4 * 2 * 0.01;
  near(pair.centerOfMass, ORIGIN);
  assert.ok(Math.abs(pair.inertia.yy - (2 * own + 2 * 2 * 0.25)) <= 1e-9);
  assert.ok(Math.abs(pair.inertia.xx - 2 * own) <= 1e-9);
});

test("gives a rod m l^2 / 3 about a perpendicular line through its end", (): void => {
  // A 3 kg, 1 m rod of 5 mm radius adds m r^2 / 4 for its thickness.
  const rod = ofMassArchetype([part("rod", { type: "cylinder", radius: 0.005, height: 1 }, { x: 0, y: 0.5, z: 0 })], 3);
  const moment: number = aboutMassArchetype(rod, ORIGIN, { x: 1, y: 0, z: 0 });
  assert.ok(Math.abs(moment - (1 + (3 * 0.005 * 0.005) / 4)) <= 1e-9, `${moment}`);
});

test("builds the centre and tensor from unrounded shares in either part order", (): void => {
  // A unit cube of share 2^600 beside a cube of side 2^300 and share 1: the large
  // cube's scalar mass rounds to zero at M = 2^-600, yet its moment adds M/6.
  const length: number = 2 ** 300;
  for (const [offset, centre, expected] of [
    [ORIGIN, ORIGIN, { xx: 1 / 3, yy: 1 / 3, zz: 1 / 3, xy: 0, xz: 0, yz: 0 }],
    [{ x: length, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { xx: 1 / 3, yy: 4 / 3, zz: 4 / 3, xy: 0, xz: 0, yz: 0 }],
    [{ x: length, y: length, z: length }, { x: 1, y: 1, z: 1 }, { xx: 7 / 3, yy: 7 / 3, zz: 7 / 3, xy: -1, xz: -1, yz: -1 }],
  ] satisfies [IAutoMovieVector3, IAutoMovieVector3, AutoMovieArchetypeMass.IInertia][])
    for (const mass of [2 ** -600, 1])
      for (const reverse of [false, true]) {
        const pair = cubes(1, length, offset, reverse);
        const made = ofMassArchetype(pair, mass, {}, { a: 2 ** 600, b: 1 });
        tensor(made, mass, expected);
        for (const axis of ["x", "y", "z"] satisfies (keyof IAutoMovieVector3)[])
          assert.ok(Math.abs(made.centerOfMass[axis] / 2 ** -300 - centre[axis]) <= 1e-12);
      }
});

test("keeps a subnormal allocation's own moment instead of its rounded mass", (): void => {
  // Shares 2^475 : 3 and sides 1 : 2^237 give 5M/12; the rounded scalar would give M/2.
  for (const mass of [2 ** -600, 1])
    for (const reverse of [false, true])
      tensor(
        ofMassArchetype(cubes(1, 2 ** 237, ORIGIN, reverse), mass, {}, { a: 2 ** 475, b: 3 }),
        mass,
        { xx: 5 / 12, yy: 5 / 12, zz: 5 / 12, xy: 0, xz: 0, yz: 0 },
      );
});

test("supports an exact subnormal singleton", (): void => {
  // (2/3) MIN_VALUE rounds to MIN_VALUE for a side-2 cube.
  const only = ofMassArchetype([part("only", { type: "box", width: 2, height: 2, depth: 2 }, ORIGIN)], Number.MIN_VALUE);
  tensor(only, Number.MIN_VALUE, { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 });
});

test("refuses an inexact subnormal implicit weight and keeps exact ones", (): void => {
  for (const factor of [1, 3])
    assert.throws(() => ofMassArchetype(distant(factor), 1, { b: 0.5 }), /Part b.*positive local volume-density product/su);
  for (const [factor, relative] of [
    [1, 1],
    [2, 0.5],
  ] satisfies [number, number][]) {
    const made = ofMassArchetype(distant(factor), 1, { b: relative });
    assert.ok(Math.abs(made.centerOfMass.x / 2 ** -51 - 1) <= 1e-12);
    assert.ok(Math.abs(made.inertia.yy / 2 ** 972 - 1) <= 1e-12);
    assert.ok(Math.abs(made.inertia.zz / 2 ** 972 - 1) <= 1e-12);
  }
  const massless = ofMassArchetype(distant(1), 1, { b: 0.5 }, { b: 0 });
  assert.equal(massless.centerOfMass.x, 0);
  assert.ok(Math.abs(massless.inertia.yy - 1 / 6) <= 1e-12);
});

test("keeps finite moments past overflowing weights, shares and squares", (): void => {
  const max: number = Number.MAX_VALUE;
  const unit: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 1, depth: 1 };
  const twin = ofMassArchetype([part("a", unit, ORIGIN), part("b", unit, { x: 2, y: 0, z: 0 })], 8, { a: max, b: max });
  assert.ok(close(twin.centerOfMass.x, 1) && close(twin.inertia.xx, 8 / 6) && close(twin.inertia.yy, 8 / 6 + 8));
  const large: number = max / 4;
  const box = ofMassArchetype([part("a", unit, ORIGIN)], large, {}, { a: max });
  assert.ok(close(box.inertia.xx / large, 1 / 6) && box.mass === large);
  const flat = ofMassArchetype([part("a", { type: "box", width: 1.5e154, height: 1.5e154, depth: 1e-300 }, ORIGIN)], 1e-300);
  assert.ok(close(flat.inertia.xx, 1.875e7) && close(flat.inertia.zz, 3.75e7));
  const capsule = ofMassArchetype([part("a", { type: "capsule", radius: 1e-100, height: 4e154 }, ORIGIN)], 1);
  assert.ok(close(capsule.inertia.xx / 1e308, 4 / 3) && close(capsule.inertia.yy / 1e-200, 0.5));
});

test("refuses nonpositive mass, density, share or size and an unrepresentable local moment", (): void => {
  const unit: IAutoMovieModelPart = part("a", { type: "box", width: 1, height: 1, depth: 1 }, ORIGIN);
  for (const mass of [0, -1]) assert.throws(() => ofMassArchetype([unit], mass));
  for (const density of [0, -1]) assert.throws(() => ofMassArchetype([unit], 1, { a: density }));
  for (const share of [-1, 0]) assert.throws(() => ofMassArchetype([unit], 1, {}, { a: share }));
  for (const side of [0, -1, Number.MAX_VALUE])
    assert.throws(() => ofMassArchetype([part("a", { type: "box", width: side, height: side, depth: side }, ORIGIN)], 1));
  // Izz = (x^2 + y^2) / 12 underflows for 1e-200 sides, though mass 1e100 could restore it.
  assert.throws(
    () => ofMassArchetype([part("a", { type: "box", width: 1e-200, height: 1e-200, depth: 1e100 }, ORIGIN)], 1e100),
    /principal moments/u,
  );
});

/*
 * A unit cube `a` at the origin and a cube `b` of the given side at an offset.
 */
test("turns a placed convex cell's tensor about its own off-origin centroid", (): void => {
  // A 12 kg, 2 by 3 by 4 m cell centred off its origin, turned 30 degrees about Z and moved to (3, 4, 5).
  const centre: IAutoMovieVector3 = { x: 0.5, y: -0.25, z: 1.25 };
  const cell = ofConvexCellArchetype(archetypeBoxCorners({ x: 2, y: 3, z: 4 }, centre));
  const [cos, sin] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  const turned = ofMassArchetype(
    [cellPart("cell", cell, { x: 3, y: 4, z: 5 }, { x: 0, y: 0, z: Math.sin(Math.PI / 12), w: Math.cos(Math.PI / 12) })],
    12,
    {},
    {},
    new Map([["cell", cell]]),
  );
  near(turned.centerOfMass, { x: 3 + cos * centre.x - sin * centre.y, y: 4 + sin * centre.x + cos * centre.y, z: 5 + centre.z });
  const [xx, yy] = [25 / 12, 20 / 12];
  tensor(turned, 12, { xx: cos ** 2 * xx + sin ** 2 * yy, yy: sin ** 2 * xx + cos ** 2 * yy, zz: 13 / 12, xy: cos * sin * (xx - yy), xz: 0, yz: 0 });
});

test("weights separated convex cells by their own volumes", (): void => {
  // A 0.25 m and a 0.5 m wall, 2.5 m tall and 1 m deep, 2 m apart: 3 kg and 6 kg of 9.
  const [thin, thick, height, depth] = [0.25, 0.5, 2.5, 1];
  const [left, right] = [-1 - thin / 2, 1 + thick / 2];
  const cells = new Map([
    ["left", ofConvexCellArchetype(archetypeBoxCorners({ x: thin, y: height, z: depth }))],
    ["right", ofConvexCellArchetype(archetypeBoxCorners({ x: thick, y: height, z: depth }))],
  ]);
  const walls = ofMassArchetype(
    [cellPart("left", cells.get("left")!, { x: left, y: 0, z: 0 }), cellPart("right", cells.get("right")!, { x: right, y: 0, z: 0 })],
    9,
    {},
    {},
    cells,
  );
  const centre: number = (3 * left + 6 * right) / 9;
  near(walls.centerOfMass, { x: centre, y: 0, z: 0 });
  const offset: number = 3 * (left - centre) ** 2 + 6 * (right - centre) ** 2;
  tensor(walls, 9, {
    xx: (height ** 2 + depth ** 2) / 12,
    yy: ((3 * (thin ** 2 + depth ** 2) + 6 * (thick ** 2 + depth ** 2)) / 12 + offset) / 9,
    zz: ((3 * (thin ** 2 + height ** 2) + 6 * (thick ** 2 + height ** 2)) / 12 + offset) / 9,
    xy: 0,
    xz: 0,
    yz: 0,
  });
});

/**
 * A part showing an admitted convex cell, turned by `rotation` and moved to `at`.
 */
test("centres the body on the masses its densities and shares allocate", (): void => {
  // Block at x = 0 and slab at x = 2, both centred 0.5 m up.
  const block: IAutoMovieModelPart = part("block", { type: "box", width: 1, height: 1, depth: 1 }, { x: 0, y: 0.5, z: 0 });
  const slab: IAutoMovieModelPart = part("slab", { type: "box", width: 1, height: 1, depth: 2 }, { x: 2, y: 0.5, z: 0 });
  for (const [densities, shares, x] of [
    [{}, {}, 4 / 3],
    [{ slab: 0.5 }, {}, 1],
    [{}, { block: 3, slab: 1 }, 0.5],
  ] satisfies [Record<string, number>, Record<string, number>, number][])
    near(ofMassArchetype([block, slab], 3, densities, shares).centerOfMass, { x, y: 0.5, z: 0 });
});

test("refuses a positive mass carried by no solid volume or share", (): void => {
  const plane: IAutoMovieModelPart = part("plane", { type: "plane", width: 4, depth: 4 }, ORIGIN);
  assert.throws(() => ofMassArchetype([plane], 3), /positive solid volume or mass share/u);
});

function cellPart(
  id: string,
  cell: AutoMovieArchetypeConvexCell.ICell,
  at: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: cell.geometry,
    material: null,
    attachedBone: null,
    transform: { translation: at, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
}

function cubes(sideA: number, sideB: number, offset: IAutoMovieVector3, reverse: boolean): IAutoMovieModelPart[] {
  const pair: IAutoMovieModelPart[] = [
    part("a", { type: "box", width: sideA, height: sideA, depth: sideA }, ORIGIN),
    part("b", { type: "box", width: sideB, height: sideB, depth: sideB }, offset),
  ];
  return reverse ? pair.reverse() : pair;
}

/**
 * A unit cube and a far subnormal-volume box whose implicit weight is exact
 * only for some densities.
 */
function distant(factor: number): IAutoMovieModelPart[] {
  const side: number = 2 ** -358;
  return [
    part("a", { type: "box", width: 1, height: 1, depth: 1 }, ORIGIN),
    part("b", { type: "box", width: factor * side, height: side, depth: side }, { x: 2 ** 1023, y: 0, z: 0 }),
  ];
}

function part(id: string, shape: IAutoMoviePrimitiveShape, at: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: AutoMovieArchetypeFrame.upright(at),
  };
}

function tensor(
  actual: AutoMovieArchetypeMass.IProperties,
  mass: number,
  expected: AutoMovieArchetypeMass.IInertia,
): void {
  assert.equal(actual.mass, mass);
  for (const component of COMPONENTS)
    assert.ok(
      Math.abs(actual.inertia[component] / mass - expected[component]) <= 1e-12,
      `${component}: ${actual.inertia[component] / mass}, not ${expected[component]}`,
    );
}

function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b));
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
