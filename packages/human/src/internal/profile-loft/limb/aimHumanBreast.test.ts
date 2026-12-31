import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { pointHumanBust } from "./pointHumanBust";
import { raiseHumanBust } from "./raiseHumanBust";

const BASE = { place: 2, half: 34.5, fold: 0.24, upper: 0.48 } as const;
const HEIGHT: number = 40;
/** Round ribs, from which every breast falls away to the side. */
const RIBS: IHumanLimbSkin = { middle: () => [0, 0], radius: () => 130 };

test("eliminating the apex follows separate height and rib changes on the same slope stencil", () => {
  const cage = (change: number): IHumanLimbSkin => ({ ...RIBS, radius: () => 130 + change, angular: () => 0 });
  const evaluate = (height: number, change: number) => aimHumanBreast(cage(change), BASE, 130, HEIGHT + height);
  const fitted = evaluate(0, 0);
  const rates = aimHumanBreast.differentiate(cage(0), {
    ...BASE, direction: fitted.direction, height: HEIGHT,
  }, fitted.point, [{ ...RIBS, radius: () => 0 }, { ...RIBS, radius: () => 1 }], 1);
  assert.ok(rates);
  for (const [j, h, change] of [[0, 0.01, 0], [1, 0, 0.01]] as const) {
    const a = evaluate(h, change), b = evaluate(-h, -change);
    for (const key of ["direction", "ahead", "slant"] as const) {
      const slope = (a[key] - b[key]) / 0.02;
      // Two independent apex readings each have a 2e-6 slope budget.
      assert.ok(Math.abs(rates[j]![key] - slope) < 0.001, key);
    }
  }
  assert.equal(aimHumanBreast.differentiate(cage(0), {
    ...BASE, direction: 60, height: 0,
  }, 60, [RIBS], 1), undefined);
});

test("the coupled apex Jacobian retains the finite slope and handed spacing on a moving rib", () => {
  const rad = Math.PI / 180;
  const cage: IHumanLimbSkin = {
    ...RIBS, radius: (_, d) => 130 + 4 * AutoMovieGeometryMath.cos(2 * d * rad),
  };
  let reads = 0;
  const slopes: IHumanLimbSkin = {
    ...cage,
    angular: (_, d) => {
      ++reads;
      return -8 * rad * AutoMovieGeometryMath.sin(2 * d * rad);
    },
  };
  for (const width of [65, 100, 130, 220, 400]) {
    const reference = aimHumanBreast(cage, BASE, width, HEIGHT);
    const fitted = aimHumanBreast(slopes, BASE, width, HEIGHT);
    assert.ok(Math.abs(fitted.point - reference.point) < 0.01);
    assert.ok(Math.abs(fitted.direction - reference.direction) < 0.01);
    assert.ok(Math.abs(fitted.ahead - reference.ahead) < 0.01);
    assert.ok(Math.abs(fitted.slant - reference.slant) < 0.005);
  }
  assert.ok(reads > 0);
});

const sectionOf = (direction: number): number[] => {
  const mound: IHumanMound = { ...BASE, direction, height: HEIGHT };
  return Array.from({ length: 360 }, (_, degree) => raiseHumanBust(130, mound, degree, 0));
};

test.each([90, 110, 130])("the foremost points of both breasts stand %s apart", (width): void => {
  const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, width, HEIGHT);
  assert.ok(Math.abs(slant) < 1e-6, `${slant}`);
  const section: readonly number[] = sectionOf(direction);
  assert.ok(Math.abs(2 * pointHumanBust(section) - width) < 0.2, `${2 * pointHumanBust(section)} for ${width}`);
  const foremost: number = Math.max(...section.slice(0, 91).map((radius, degree) => radius * AutoMovieGeometryMath.sin(degree * Math.PI / 180)));
  assert.ok(Math.abs(ahead - foremost) < 0.1, `${ahead} and ${foremost}`);
});

test("tells how far the skin still comes forward where the ribs fall back too fast", (): void => {
  const [near, far] = [200, 220].map((width) => aimHumanBreast(RIBS, BASE, width, HEIGHT));
  assert.ok(far!.slant > near!.slant && near!.slant > 0, `${near!.slant} and ${far!.slant}`);
  assert.ok(far!.direction < near!.direction);
});

test.each([50, 60, 70])("the position and slope at a spacing of %s include both projections", (width): void => {
  const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, width, HEIGHT);
  const mound: IHumanMound = { ...BASE, direction, height: HEIGHT };
  // Locate the reported point without using the aiming routine's angular offset.
  const angle = AutoMovieGeometryMath.atan2(ahead, width / 2);
  const point = angle * 180 / Math.PI;
  const radius = (at: number): number => raiseHumanBust(130, mound, at, 0);
  assert.ok(Math.abs(radius(point) * AutoMovieGeometryMath.cos(angle) - width / 2) < 1e-6);
  assert.ok(Math.abs(radius(point) * AutoMovieGeometryMath.sin(angle) - ahead) < 1e-6);
  // Read the radial derivative on the same half-degree interval as the fit.
  const change = (radius(point + 0.25) - radius(point - 0.25)) / 0.5;
  const slope = change + radius(point) * Math.PI / 180 * width / (2 * ahead);
  assert.ok(Math.abs(slope - slant) < 1e-5, `${slope} for ${slant}`);
});

test("a falling rib and a wide spacing stop at opposite offsets with the remaining slope", () => {
  const falling: IHumanLimbSkin = {
    ...RIBS,
    radius: (_, turn) => Math.max(1, 130 - 4 * (turn - 55)),
  };
  for (const [ribs, width, share] of [[falling, 130, -0.45], [RIBS, 220, 0.7]] as const) {
    const { point, direction, slant, ahead } = aimHumanBreast(ribs, BASE, width, HEIGHT);
    assert.equal(direction, point - share * BASE.half);
    assert.ok(share * slant > 0);
    const mound = { ...BASE, height: HEIGHT, direction };
    const at = (turn: number) => raiseHumanBust(ribs.radius(BASE.place, turn), mound, turn, 0);
    const angle = point * Math.PI / 180;
    assert.ok(Math.abs(2 * at(point) * AutoMovieGeometryMath.cos(angle) - width) < 0.1);
    assert.ok(Math.abs(at(point) * AutoMovieGeometryMath.sin(angle) - ahead) < 0.1);
    const slope = (at(point + 0.25) - at(point - 0.25)) / 0.5 + at(point) * Math.PI / 180 * AutoMovieGeometryMath.cos(angle) / AutoMovieGeometryMath.sin(angle);
    assert.ok(Math.abs(slant - slope) < 0.005);
  }
});

test("a flat section and an impossible spacing retain the side boundary", () => {
  const flat = aimHumanBreast({ ...RIBS, radius: () => 0 }, BASE, 130, 0);
  assert.equal(flat.point, 18);
  assert.equal(flat.ahead, 0);
  assert.equal(flat.slant, 0);
  const wide = aimHumanBreast(RIBS, BASE, 400, HEIGHT);
  assert.equal(wide.point, 18);
  assert.equal(wide.direction, 18 - 0.7 * BASE.half);
  assert.ok(wide.slant > 0);
});

test("nearby chest projections keep the spacing and reuse the rib slope in each correction", () => {
  const widths = [50, 60, 70, 90, 110, 130];
  for (const repeats of [1, 2]) {
    let reads = 0;
    const ribs: IHumanLimbSkin = {
      ...RIBS,
      radius: () => {
        ++reads;
        return 130;
      },
    };
    for (let i = 0; i < repeats; ++i) for (const width of widths) {
      const cold = aimHumanBreast(ribs, BASE, width, HEIGHT);
      const warm = aimHumanBreast(ribs, BASE, width, HEIGHT + 0.5, cold.point, cold.point - cold.direction);
      for (const [result, height] of [[cold, HEIGHT], [warm, HEIGHT + 0.5]] as const) {
        const { point, direction, ahead, slant } = result;
        const radius = raiseHumanBust(130, { ...BASE, height, direction }, point, 0);
        assert.ok(Math.abs(2 * radius * AutoMovieGeometryMath.cos(point * Math.PI / 180) - width) < 0.1);
        assert.ok(Math.abs(radius * AutoMovieGeometryMath.sin(point * Math.PI / 180) - ahead) < 0.1);
        assert.ok(Math.abs(slant) <= 0.005);
      }
    }
    // One seed and fifteen three-point slope readings per pair on
    // average, including the probes. The old six pairs used 282 reads.
    assert.ok(reads <= repeats * widths.length * (1 + 15 * 3), String(reads));
  }
});

test("solves the bust point and breast centre together in few rib reads", (): void => {
  let reads: number = 0;
  const counted: IHumanLimbSkin = {
    middle: () => [0, 0],
    radius: () => {
      ++reads;
      return 130;
    },
  };
  const cold = aimHumanBreast(counted, BASE, 130, HEIGHT);
  // 2D Newton solves both angles together in ~15-30 rib reads (nested Illinois took 35+); warm-started from a neighbouring height takes <= 15.
  assert.ok(reads <= 30, `cold reads: ${reads}`);
  assert.ok(Math.abs(cold.slant) < 1e-6, `${cold.slant}`);
  reads = 0;
  const warm = aimHumanBreast(counted, BASE, 130, HEIGHT + 0.5, cold.point, cold.point - cold.direction);
  assert.ok(reads <= 24, `warm reads: ${reads}`);
  assert.ok(Math.abs(warm.slant) < 1e-6, `${warm.slant}`);
});
