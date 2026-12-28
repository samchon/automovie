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
