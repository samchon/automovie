import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftChain, AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewChain,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanConicLoftReader } from "../conic-loft/humanConicLoftReader";
import { humanConicLoftResolver } from "../conic-loft/humanConicLoftResolver";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import type { IHumanMeasuredArcPair } from "./IHumanMeasuredArcPair";
import type { IHumanMeasuredMatch } from "./IHumanMeasuredMatch";
import type { IHumanMeasuredSide } from "./IHumanMeasuredSide";
import type { IHumanMeasuredWall } from "./IHumanMeasuredWall";
import { buildHumanMeasuredWall } from "./buildHumanMeasuredWall";

/** Two exact eighth-circle conics, scaled laterally to a half ellipse. */
function side(reach: number): IHumanMeasuredSide {
  const weight: number = Math.cos(Math.PI / 8);
  const arc: IHumanMeasuredArcPair = {
    median: new Array(4).fill(Math.SQRT2 - 1),
    axial: new Array(4).fill(weight / (1 + weight)),
    lateral: "equal",
  };
  return {
    reach: new Array(4).fill(reach),
    contact: [0, 0, 0, 0],
    front: arc,
    back: arc,
  };
}

const wall: IHumanMeasuredWall = {
  stations: [0, 20, 40, 60],
  front: [20, 20, 20, 20],
  back: [-20, -20, -20, -20],
  positive: side(20),
  negative: "mirror",
};

function loft(input: IHumanMeasuredWall): IAutoMovieViewLoft.IResult {
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: "trunk",
    centres: [[0, 0, 0], [0, 60, 0]],
    halves: [],
    up: [1, 0, 0],
    ...buildHumanMeasuredWall(input),
  };
  return AutoMovieHumanConicLoft.create(family, family.knots);
}

test("the two measured flanks can trade places without changing the sagittal section", (): void => {
  const phases: number[] = [0, 0.5, Math.PI / 2, 2.2, Math.PI, 4, 1.5 * Math.PI, 5.6];
  for (const reflected of [false, true]) {
    const right: number = reflected ? 30 : 12;
    const left: number = reflected ? 12 : 30;
    const shape: IAutoMovieViewLoft.IResult = loft({
      ...wall,
      positive: side(right),
      negative: side(left),
    });
    assert.ok(shape.chain && shape.surface);
    for (const station of [0, 10, 20, 40, 60]) {
      const ring: IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null> =
        AutoMovieGeometryLoftChain.ring(shape.chain, station, phases);
      assert.ok(ring.success);
      for (const [i, phase] of phases.entries()) {
        const c: number = Math.cos(phase);
        const s: number = Math.sin(phase);
        const reach: number = s < 0 ? left : right;
        // Ray against x²/20² + z²/reach² = 1, independent of conic weights.
        const r: number = 1 / Math.hypot(c / 20, s / reach);
        const [x, y, z]: AutoMovieVector3Tuple = ring.value[i]!;
        assert.ok(nclose(x, r * c, 1e-10));
        assert.ok(nclose(y, station, 1e-10));
        assert.ok(nclose(z, r * s, 1e-10));
        const jet: IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> =
          shape.surface.jet(station, phase);
        assert.ok(jet.success);
        // The outward gradient is orthogonal to the phase tangent.
        const [dx, , dz]: AutoMovieVector3Tuple = jet.value.v;
        assert.ok(nclose(x * dx / 400 + z * dz / (reach * reach), 0, 1e-10));
        assert.ok(x * dz - z * dx > 0);
      }
    }
  }
});

test("off-axis contacts retain unequal anterior and posterior curvatures on reflection", (): void => {
  const positive: IHumanMeasuredSide = {
    ...side(15),
    contact: [4, 4, 4, 4],
    front: {
      median: [0.5, 0.5, 0.5, 0.5],
      axial: [0.3, 0.3, 0.3, 0.3],
      lateral: [0.4, 0.4, 0.4, 0.4],
    },
    back: {
      median: [0.25, 0.25, 0.25, 0.25],
      axial: [0.6, 0.6, 0.6, 0.6],
      lateral: [0.7, 0.7, 0.7, 0.7],
    },
  };
  for (const negative of ["mirror", positive] as const) {
    const { layout, values } = buildHumanMeasuredWall({ ...wall, positive, negative });
    const { input }: IAutoMovieHumanConicSection.IChain =
      humanConicSectionPrepare(layout)(values.map((row: number[]): number => row[1]!));
    // Between the front and side, the midpoint (12, 7.5) advances
    // halfway to the rectangular corner (20, 15). Behind, the
    // midpoint (-8, 7.5) advances one quarter towards (-20, 15).
    assert.deepEqual(input.points, [
      [20, 0], [16, 11.25], [4, 15], [-11, 9.375],
      [-20, 0], [-11, -9.375], [4, -15], [16, -11.25],
    ]);
    assert.deepEqual(input.shoulders, [0.3, 0.4, 0.7, 0.6, 0.6, 0.7, 0.4, 0.3]);
  }
});

test("four independent contacts keep their signed position and quadrant order", (): void => {
  const { layout, values } = buildHumanMeasuredWall({
    ...wall,
    offsets: { front: [2, 2, 2, 2], back: [-3, -3, -3, -3] },
    positive: { ...side(15), contact: [4, 4, 4, 4] },
    negative: { ...side(17), contact: [-5, -5, -5, -5] },
  });
  const { input }: IAutoMovieHumanConicSection.IChain =
    humanConicSectionPrepare(layout)(values.map((row: number[]): number => row[1]!));
  assert.deepEqual([input.points[0], input.points[2], input.points[4], input.points[6]], [
    [20, 2], [4, 15], [-20, -3], [-5, -17],
  ]);
});

test("the axis must lie inside the curved section even when every contact is admissible", (): void => {
  function shifted(lower: number): IHumanMeasuredWall {
    const offset: number[] = [90, 90, 90, 90];
    return {
      ...wall,
      front: [100, 100, 100, 100],
      back: [-lower, -lower, -lower, -lower],
      offsets: { front: offset, back: offset },
      positive: { ...side(100), contact: offset },
      negative: { ...side(lower), contact: offset },
    };
  }
  // The southwest arc is a circle about (90,90). Both chords miss
  // the axis but only the 130 mm radius encloses it (90 sqrt(2) mm).
  assert.throws(() => buildHumanMeasuredWall(shifted(10)), /Invalid wall/);
  const shape: IAutoMovieViewLoft.IResult = loft(shifted(40));
  assert.ok(shape.chain);
  const ring: IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null> =
    AutoMovieGeometryLoftChain.ring(shape.chain, 20, [5 * Math.PI / 4]);
  assert.ok(ring.success);
  const [x, , z]: AutoMovieVector3Tuple = ring.value[0]!;
  assert.ok(nclose(Math.hypot(x, z), 130 - 90 * Math.SQRT2, 1e-10));
});

test("matching the named return equalizes curvature only on the requested side and interval", (): void => {
  const pair: IHumanMeasuredArcPair = {
    median: [0.4, 0.4, 0.4, 0.4],
    axial: [0.4, 0.4, 0.4, 0.4],
    lateral: [0.6, 0.6, 0.6, 0.6],
  };
  const flank: IHumanMeasuredSide = { ...side(20), front: pair, back: pair };
  const shape: IHumanMeasuredWall = { ...wall, positive: flank, negative: flank };
  for (const side of ["positive", "negative"] as const)
    for (const contact of ["front", "back"] as const) {
      const match: IHumanMeasuredMatch = {
        side, contact,
        startStationMm: 10,
        enterStationMm: 20,
        leaveStationMm: 40,
        endStationMm: 50,
      };
      const read: ReturnType<typeof humanConicLoftResolver> =
        humanConicLoftResolver(buildHumanMeasuredWall({ ...shape, match }));
      for (const s of [0, 20, 30, 40, 60]) {
        const { input } = read.resolve(s);
        const section: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(input);
        assert.equal(section.fault, null);
        let medians: number = 0;
        for (const [i, [x, y]] of input.points.entries()) {
          if (x === 0 || y === 0) continue;
          ++medians;
          // Midpoint (10,10) advances 40% towards (20,20).
          assert.ok(nclose(Math.abs(x), 14, 1e-12));
          assert.ok(nclose(Math.abs(y), 14, 1e-12));
          const active: boolean = s >= 20 && s <= 40 &&
            (x > 0) === (contact === "front") && (y > 0) === (side === "positive");
          const { before, after } = section.joins[i]!;
          assert.equal(nclose(before, after, 1e-12), active);
        }
        assert.equal(medians, 4);
      }
      assert.throws(() => buildHumanMeasuredWall({ ...wall, match }), /unilateral/);
      assert.throws(() => buildHumanMeasuredWall({
        ...shape, match, girths: [null, 120, null, null],
      }), /measured girth/);
      for (const [startStationMm, endStationMm] of [
        [0, Infinity],
        [-Number.MAX_VALUE, Number.MAX_VALUE],
      ] as const)
        assert.throws(() => buildHumanMeasuredWall({
          ...shape, match: { ...match, startStationMm, endStationMm },
        }), /finite stations/);
    }
});

test("only the designated tape reopens a fitted pair of quarters", (): void => {
  // Give the second station smaller odds for every conic share. Solving
  // a 40π tape there must restore a circle while the first fit stays flat.
  const original: IHumanMeasuredSide = side(20);
  if (original.front === "ellipse") throw new Error("Expected fitted conics.");
  function reduce(column: readonly number[]): number[] {
    return column.map((v: number, i: number): number =>
      i < 2 ? v / (2 - v) : v,
    );
  }
  const reduced: IHumanMeasuredArcPair = {
    median: reduce(original.front.median),
    axial: reduce(original.front.axial),
    lateral: "equal",
  };
  const shape: IAutoMovieViewLoft.IResult = loft({
    ...wall,
    positive: { ...original, front: reduced, back: reduced },
    girths: [null, 40 * Math.PI, null, null],
  });
  assert.ok(shape.chain);
  for (const station of wall.stations) {
    const ring: IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null> =
      AutoMovieGeometryLoftChain.ring(shape.chain, station, [0, Math.PI / 4, Math.PI / 2, 2.9]);
    assert.ok(ring.success);
    for (const [i, [x, , z]] of ring.value.entries()) {
      const radius: number = Math.hypot(x, z);
      if (station === 0 && (i === 1 || i === 3)) assert.ok(radius < 20);
      else assert.ok(nclose(radius, 20, 1e-10));
    }
  }
});

test("invalid sites, clipped extrema and impossible tapes refuse without changing accepted controls", (): void => {
  const accepted: ReturnType<typeof buildHumanMeasuredWall> = buildHumanMeasuredWall(wall);
  for (const edit of [
    { stations: [0, 20, 20, 60] },
    { front: [20, 20, Infinity, 20] },
    { offsets: { front: [1, 1, 1, 1], back: [0, 0, 0, 0] } },
    {
      negative: side(20),
      offsets: { front: [19.99, 1, 1, 1], back: [0, 0, 0, 0] },
    },
    {
      negative: side(20),
      offsets: { front: [0, 0, 0, 0], back: [0, -19.99, 0, 0] },
    },
    { girths: new Array<number>(4) },
    {
      positive: {
        ...side(20),
        front: {
          median: new Array<number>(4),
          axial: [0.5, 0.5, 0.5, 0.5],
          lateral: "equal" as const,
        },
      },
    },
    { back: [-20, -20] },
    { positive: { ...side(15), reach: [12, 15, 0, 20] } },
    { negative: { ...side(15), contact: [0, 19.99, 0, 0] } },
    { girths: [null, NaN, null, null] },
    { girths: [null, 40 * Math.PI, 200, null] },
  ]) {
    assert.throws((): void => {
      buildHumanMeasuredWall({ ...wall, ...edit });
    });
  }
  accepted.knots[0] = 5;
  accepted.values[0]![0] = 1;
  assert.ok(nclose(wall.stations[0]!, 0, 1e-14));
  assert.ok(nclose(wall.front[0]!, 20, 1e-14));
});

test("independent transverse translations preserve a round tape, its normals and all four contacts", (): void => {
  // A moving centre on a straight axis. At each station the four contacts
  // belong to one translated circle. Its section remains round between knots
  // because every offset and radius is affine in the material station.
  const contact: number[] = [1, 2, 3, 4];
  const offsets: number[] = [-3, -1, 1, 3];
  const shape: IAutoMovieViewLoft.IResult = loft({
    stations: wall.stations,
    front: [21, 22, 23, 24],
    back: [-19, -18, -17, -16],
    offsets: { front: offsets, back: offsets },
    positive: { contact, reach: [17, 19, 21, 23], front: "ellipse", back: "ellipse" },
    negative: { contact, reach: [23, 21, 19, 17], front: "ellipse", back: "ellipse" },
    girths: [40 * Math.PI, null, null, null],
  });
  assert.ok(shape.surface);
  for (const s of [0, 10, 20, 40, 55, 60]) {
    const u: number = 1 + s / 20;
    const v: number = s / 10 - 3;
    for (const phase of [0, 0.3, 1.2, 2.3, 3.5, 4.9, 6.1]) {
      const jet: IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> =
        shape.surface.jet(s, phase);
      assert.ok(jet.success);
      const [x, y, z]: AutoMovieVector3Tuple = jet.value.p;
      const [dx, , dz]: AutoMovieVector3Tuple = jet.value.v;
      assert.ok(nclose(y, s, 1e-10));
      assert.ok(nclose(Math.hypot(x - u, z - v), 20, 1e-10));
      assert.ok(nclose((x - u) * dx + (z - v) * dz, 0, 1e-10));
    }
  }
});

test("fitted shoulders keep their raw ordinates until interpolation, measured ones cannot overshoot", (): void => {
  const pair: IHumanMeasuredArcPair = {
    median: [0.5, 0.5, 0.5, 0.5],
    axial: [0.9, 0.7, 0.5, 0.3],
    lateral: "equal",
  };
  assert.throws(() => buildHumanMeasuredWall({
    ...wall,
    positive: { ...side(20), front: pair },
  }), /shoulder/);
  const family: ReturnType<typeof buildHumanMeasuredWall> = buildHumanMeasuredWall({
    ...wall,
    positive: { ...side(20), front: { ...pair, source: "spline" } },
  });
  const read: (s: number) => number[] = humanConicLoftReader(family);
  const resolve: ReturnType<typeof humanConicSectionPrepare> =
    humanConicSectionPrepare(family.layout);
  // The natural spline reproduces the line through all four ordinates.
  assert.ok(nclose(resolve(read(10)).input.shoulders[0]!, 0.8, 1e-14));
  assert.ok(resolve(read(0)).input.shoulders[0]! < 0.9);
});
