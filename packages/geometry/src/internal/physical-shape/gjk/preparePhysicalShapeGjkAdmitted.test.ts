import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { ulps } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { PLACEMENT_ACCURACY } from "../../built-environment-limits/PLACEMENT_ACCURACY";
import { weldDistance } from "../../mesh-topology/weldDistance";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { GjkEnclosure } from "./GjkEnclosure";
import { preparePhysicalShapeGjk } from "./preparePhysicalShapeGjk";
import { preparePhysicalShapeGjkAdmitted } from "./preparePhysicalShapeGjkAdmitted";
import { probeGjkExact } from "./probeGjkExact";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";

type Solid = AutoMovieGeometryPhysicsGjkTypes.ISolid;
type Bound = AutoMovieGeometryPhysicsGjkTypes.IBound;

/** The per-query reference: admit both solids, then certify on a fresh enclosure. */
function certified(a: Solid, b: Solid, floor?: number, axis?: IAutoMovieVector3): Bound {
  if (
    !admitsGjkRadius(a.radius) ||
    !admitsGjkRadius(b.radius) ||
    !admitsGjkPoints(a.points) ||
    !admitsGjkPoints(b.points)
  )
    return { lower: -Infinity, upper: Infinity };
  const arithmetic: GjkEnclosure = new GjkEnclosure();
  return certifyGjkDistance(
    a.points,
    b.points,
    toGjkExactVector,
    probeGjkExact,
    arithmetic.add(toGjkExactInterval(a.radius), toGjkExactInterval(b.radius)),
    floor,
    axis,
    arithmetic,
  );
}

/** A unit cube's corners about a centre. */
function cube(cx: number, cy: number, cz: number): IAutoMovieVector3[] {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push({ x: cx + x, y: cy + y, z: cz + z });
  return corners;
}

/** 48 golden-angle points on a 0.3 m sphere about (0, 1.25, 0.2): a dense hull core. */
function dense(): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < 48; ++i) {
    const y: number = 1 - (2 * (i + 0.5)) / 48;
    const ring: number = Math.sqrt(1 - y * y);
    const angle: number = i * Math.PI * (3 - Math.sqrt(5));
    points.push({ x: 0.3 * ring * Math.cos(angle), y: 1.25 + 0.3 * y, z: 0.2 + 0.3 * ring * Math.sin(angle) });
  }
  return points;
}

// Separated and overlapping solids: a box, a capsule clear of it, a dense hull
// above it and a ball whose centre lies inside the box.
const BOX: Solid = { points: cube(0, 0, 0), radius: 0 };
const CAPSULE: Solid = { points: [{ x: 2, y: -0.3, z: 0.1 }, { x: 2, y: 0.4, z: -0.2 }], radius: 0.25 };
const HULL: Solid = { points: dense(), radius: 0.015625 };
const BALL: Solid = { points: [{ x: 0.25, y: 0.125, z: 0 }], radius: 0.5 };
const SOLIDS: readonly Solid[] = [BOX, CAPSULE, HULL, BALL];

/** The solid, reached through getters that count every read of its fields. */
function counted(solid: Solid): { solid: Solid; reads: () => number } {
  let reads: number = 0;
  return {
    solid: {
      get points() {
        ++reads;
        return solid.points;
      },
      get radius() {
        ++reads;
        return solid.radius;
      },
    },
    reads: () => reads,
  };
}

describe("preparePhysicalShapeGjkAdmitted", () => {
  it("admits each solid once across repeated, reversed and shuffled queries", () => {
    const sources = SOLIDS.map(counted);
    const { admit, query } = preparePhysicalShapeGjkAdmitted(0.05);
    const admitted = sources.map((source) => admit(source.solid));
    // Every ordered pair, then the same pairs reversed, then a fixed shuffle, twice over.
    const order: [number, number][] = [];
    for (let i: number = 0; i < 4; ++i) for (let j: number = 0; j < 4; ++j) if (i !== j) order.push([i, j]);
    const rounds: [number, number][] = [...order, ...[...order].reverse(), ...order.map((_, k) => order[(k * 7) % order.length]!)];
    // A second reader without a floor interleaves with the first on the same admissions.
    const open = preparePhysicalShapeGjkAdmitted();
    for (let pass: number = 0; pass < 2; ++pass)
      for (const [i, j] of rounds) {
        query(admitted[i], admitted[j]);
        open.query(admitted[j], admitted[i]);
      }
    // One admission reads the radius and the core once.
    assert.deepEqual(sources.map((source) => source.reads()), [2, 2, 2, 2]);

    // The borrowed-array reader admits on every read, which the same count
    // exposes: each solid takes part in 18 of the 36 pairs, two reads each.
    const live = preparePhysicalShapeGjk(0.05);
    for (const [i, j] of rounds) live(sources[i]!.solid, sources[j]!.solid);
    assert.deepEqual(sources.map((source) => source.reads()), [38, 38, 38, 38]);
  });

  it("returns the per-query certified bound bit for bit, seeds and floors included", () => {
    for (const floor of [undefined, -0.25, 0, 0.05, 1.5])
      for (const a of SOLIDS)
        for (const b of SOLIDS) {
          const { admit, query } = preparePhysicalShapeGjkAdmitted(floor);
          const cold: Bound = query(admit(a), admit(b));
          assert.deepEqual(cold, certified(a, b, floor));
          // A warm read reuses the cold proof axis, or a fixed seed when none was proved.
          const seed: IAutoMovieVector3 = cold.axis ?? { x: 0, y: -1, z: 0 };
          assert.deepEqual(query(admit(a), admit(b), seed), certified(a, b, floor, seed));
          assert.deepEqual(preparePhysicalShapeGjk(floor)(a, b, seed), certified(a, b, floor, seed));
        }
  });

  it("encloses the distance of a clear pair as closely as it converges, along the axis between them", () => {
    const { admit, query } = preparePhysicalShapeGjkAdmitted();
    for (const [a, b] of [[BOX, CAPSULE], [CAPSULE, BOX]] as const) {
      const { lower, upper, axis } = query(admit(a), admit(b));
      // The capsule's segment lies in x = 2, 1.5 m from the face x = 0.5, and its radius is 0.25 m.
      assert.ok(lower <= 1.25 && upper >= 1.25 && upper - lower <= PLACEMENT_ACCURACY, `${lower} ${upper}`);
      // Every other direction shows a smaller distance between the two.
      const length: number = Math.hypot(axis!.x, axis!.y, axis!.z);
      assert.ok(Math.abs(axis!.x) / length > 1 - PLACEMENT_ACCURACY, JSON.stringify(axis));
    }
  });

  it("answers alike for one pair at any size and place", () => {
    const { admit, query } = preparePhysicalShapeGjkAdmitted();
    const laid = (solid: Solid, size: number, away: number, shift: number): Solid => ({
      points: solid.points.map(({ x, y, z }) => ({ x: away + size * (x + shift), y: size * y, z: size * z })),
      radius: size * solid.radius,
    });
    for (const size of [1e-4, 1, 1e4]) for (const away of [0, 1e4]) {
      // The coordinates of the pair round to this much, and so do both of its proved bounds.
      const near: number = weldDistance(4 * (away + 4 * size));
      const { lower, upper } = query(admit(laid(BOX, size, away, 0)), admit(laid(CAPSULE, size, away, 0)));
      assert.ok(
        lower <= 1.25 * size + near && upper >= 1.25 * size - near && upper - lower <= near,
        `${size} at ${away}: ${lower} ${upper}`,
      );
      // The capsule's segment lies in x = 2, so it goes into the box when it comes 1.75 m nearer.
      const met: Bound = query(admit(laid(BOX, size, away, 0)), admit(laid(CAPSULE, size, away, -1.75)));
      assert.ok(met.upper < 0, `${size} at ${away}: ${met.upper}`);
    }
  });

  it("proves of a buried ball only that its centre is inside, so by its radius and without an axis", () => {
    const { admit, query } = preparePhysicalShapeGjkAdmitted();
    const { lower, upper, axis } = query(admit(BOX), admit(BALL));
    // The ball's centre is 0.25 m inside the face x = 0.5 and its radius 0.5 m, so it is 0.75 m deep. The
    // query measures no depth of two cores that meet, and leaves the lower side open.
    assert.equal(lower, -Infinity);
    assert.ok(upper >= -0.5 && upper <= -0.5 + ulps(0.5, 4), `${upper}`);
    assert.equal(axis, undefined);
  });

  it("bounds round solids whose cores meet within rounding by both radii", () => {
    const { admit, query } = preparePhysicalShapeGjkAdmitted();
    const both = (a: Solid, b: Solid): readonly Bound[] =>
      [query(admit(a), admit(b)), query(admit(b), admit(a)), certified(a, b), certified(b, a)];
    // Two segments through (0.1, 0.2, 0.3), a place that is an end of neither.
    const through = (x: number, y: number, z: number, radius: number): Solid => ({
      points: [
        { x: 0.1 - 0.3 * x, y: 0.2 - 0.3 * y, z: 0.3 - 0.3 * z },
        { x: 0.1 + 0.7 * x, y: 0.2 + 0.7 * y, z: 0.3 + 0.7 * z },
      ],
      radius,
    });
    for (const { lower, upper } of both(through(0.3, -0.7, 0.2, 0.01), through(-0.6, 0.1, 0.9, 0.02)))
      assert.ok(lower <= -0.03 && upper >= -0.03 && upper <= -0.03 + 1e-15, `${lower} ${upper}`);
    // The end of a cord on the edge of a wedge: the reducer's rounding leaves
    // one weight of the triangle below zero.
    const cord: Solid = { points: [{ x: 0.0875, y: 0.023749999999999997, z: -0.06 }, { x: 0.0875, y: 0.023750000000000004, z: 0 }], radius: 0.00025 };
    const wedge: Solid = {
      points: [0.001, 0].flatMap((z) => [{ x: 0.04375, y: 0, z }, { x: 0.0875, y: 0, z }, { x: 0.0875, y: 0.0475, z }]),
      radius: 0,
    };
    for (const { upper } of both(cord, wedge)) assert.ok(upper >= -0.00025 && upper <= -0.00025 + 1e-15, `${upper}`);
  });

  it("refuses an empty core or a negative radius with an unresolved bound", () => {
    const unresolved: Bound = { lower: -Infinity, upper: Infinity };
    const { admit, query } = preparePhysicalShapeGjkAdmitted();
    for (const refused of [
      { points: [], radius: 0 },
      { points: cube(0, 0, 0), radius: -Number.MIN_VALUE },
    ]) {
      assert.equal(admit(refused), undefined);
      assert.deepEqual(query(admit(refused), admit(BOX)), unresolved);
      assert.deepEqual(query(admit(BOX), admit(refused)), unresolved);
      assert.deepEqual(query(admit(BOX), admit(refused)), certified(BOX, refused));
    }
  });

  it("stops at its first certified enclosure under an infinite floor instead of refusing it", () => {
    // Every finite upper endpoint falls below an infinite floor, so the first
    // finite upper ends the search; the bound still encloses the cold one.
    const point: Solid = { points: [{ x: 0, y: 0, z: 0 }], radius: 0 };
    const { admit, query } = preparePhysicalShapeGjkAdmitted(Infinity);
    for (const [a, b] of [
      [point, point],
      [BOX, CAPSULE],
    ] as const) {
      const bound: Bound = query(admit(a), admit(b));
      const cold: Bound = certified(a, b);
      assert.ok(bound.upper < Infinity, `${bound.upper}`);
      assert.ok(bound.lower <= cold.lower && bound.upper >= cold.upper);
    }
    // Two coincident points: the first support pair already proves zero, the
    // lower endpoint signed by the zero radius negated in round-down.
    const coincident: Bound = query(admit(point), admit(point));
    assert.ok(coincident.upper >= 0);
    assert.equal(coincident.lower, -0);
  });

  it("keeps internal packed coordinate symbols non-enumerable for deepStrictEqual callers", () => {
    const { admit } = preparePhysicalShapeGjkAdmitted();
    const admitted = admit({ points: [{ x: 0.1, y: 0, z: 0 }], radius: 0.01 });
    assert.deepStrictEqual(admitted, {
      points: [{ x: 0.1, y: 0, z: 0 }],
      radius: 0.01,
    });
  });
});
