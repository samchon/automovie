import { nclose } from "@automovie/config";
import { AutoMovieCoreLoftChain } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import type { IHumanTrunkArcPair } from "./IHumanTrunkArcPair";
import type { IHumanTrunkSide } from "./IHumanTrunkSide";
import type { IHumanTrunkWall } from "./IHumanTrunkWall";
import { buildHumanTrunkWall } from "./buildHumanTrunkWall";

/** Two exact eighth-circle conics, scaled laterally to a half ellipse. */
function side(reach: number): IHumanTrunkSide {
  const weight: number = Math.cos(Math.PI / 8);
  const arc: IHumanTrunkArcPair = {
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

const wall: IHumanTrunkWall = {
  stations: [0, 20, 40, 60],
  front: [20, 20, 20, 20],
  back: [-20, -20, -20, -20],
  positive: side(20),
  negative: "mirror",
};

function loft(input: IHumanTrunkWall): IAutoMovieViewLoft.IResult {
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: "trunk",
    centres: [[0, 0, 0], [0, 60, 0]],
    halves: [],
    up: [1, 0, 0],
    ...buildHumanTrunkWall(input),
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
        AutoMovieCoreLoftChain.ring(shape.chain, station, phases);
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
  const positive: IHumanTrunkSide = {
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
    const { layout, values } = buildHumanTrunkWall({ ...wall, positive, negative });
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

test("only the designated tape reopens a fitted pair of quarters", (): void => {
  // Give the second station smaller odds for every conic share. Solving
  // a 40π tape there must restore a circle while the first fit stays flat.
  const original: IHumanTrunkSide = side(20);
  function reduce(column: readonly number[]): number[] {
    return column.map((v: number, i: number): number =>
      i < 2 ? v / (2 - v) : v,
    );
  }
  const reduced: IHumanTrunkArcPair = {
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
      AutoMovieCoreLoftChain.ring(shape.chain, station, [0, Math.PI / 4, Math.PI / 2, 2.9]);
    assert.ok(ring.success);
    for (const [i, [x, , z]] of ring.value.entries()) {
      const radius: number = Math.hypot(x, z);
      if (station === 0 && (i === 1 || i === 3)) assert.ok(radius < 20);
      else assert.ok(nclose(radius, 20, 1e-10));
    }
  }
});

test("invalid sites, clipped extrema and impossible tapes refuse without changing accepted controls", (): void => {
  const accepted: ReturnType<typeof buildHumanTrunkWall> = buildHumanTrunkWall(wall);
  for (const edit of [
    { stations: [0, 20, 20, 60] },
    { front: [20, 20, Infinity, 20] },
    { back: [-20, -20] },
    { positive: { ...side(15), reach: [12, 15, 0, 20] } },
    { negative: { ...side(15), contact: [0, 19.99, 0, 0] } },
    { girths: [null, NaN, null, null] },
    { girths: [null, 40 * Math.PI, 200, null] },
  ]) {
    assert.throws((): void => {
      buildHumanTrunkWall({ ...wall, ...edit });
    });
  }
  accepted.knots[0] = 5;
  accepted.values[0]![0] = 1;
  assert.ok(nclose(wall.stations[0]!, 0, 1e-14));
  assert.ok(nclose(wall.front[0]!, 20, 1e-14));
});
