import type { IAutoMovieHumanArmPrior } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHandBranch } from "./IHumanHandBranch";
import { readHumanHandBranch } from "./readHumanHandBranch";

test("two circular sections retain the outer arc and the opposite palm edge", () => {
  const ring: IHumanHandBranch = readHumanHandBranch([0, 0, 10, 10, 1], ellipse());
  // Subtract the circle equations. The 10 mm and 5 mm radii have centres
  // 8 mm apart. Interpolation on the 2880-step grid introduces <0.0001 mm
  // (the cosine chord error is bounded by step²/8 times the radius).
  const x: number = (100 + 64 - 25) / 16;
  const y: number = Math.sqrt(100 - x * x);
  assert.ok(Math.abs(ring.seat[0] - x) < 0.0001);
  assert.ok(Math.abs(ring.first[1] - y) < 0.0001);
  assert.ok(Math.abs(ring.last[1] + y) < 0.0001);
  assert.ok(Math.abs(ring.radii[0]! - (13 - x)) < 0.0001);
  assert.ok(Math.abs(ring.radii[ring.radii.length / 2]! - (10 + x)) < 0.0001);
  assert.ok(Object.isFrozen(ring) && Object.isFrozen(ring.radii));
  assert.ok(Object.isFrozen(ring.first) && Object.isFrozen(ring.last) && Object.isFrozen(ring.seat));
});

test("a repeated projection reads the mean once and a failed edit preserves the last good ring", () => {
  const section: number[] = [0, 0, 11, 11, 1];
  const thumb: IAutoMovieHumanArmPrior.IThenar = ellipse();
  let reads: number = 0;
  Object.defineProperty(section, 4, {
    get: (): number => {
      reads++;
      return 1;
    },
  });
  const ring: IHumanHandBranch = readHumanHandBranch(section, thumb);
  assert.ok(reads > 2880);
  reads = 0;
  thumb.valley += 0.1;
  assert.equal(readHumanHandBranch(section, thumb), ring);
  assert.equal(reads, 1);
  thumb.b = 30;
  assert.throws(() => readHumanHandBranch(section, thumb), /cross/);
  thumb.b = 8;
  assert.equal(readHumanHandBranch(section, thumb), ring);
  section[2] = 10;
  const narrower: IHumanHandBranch = readHumanHandBranch(section, thumb);
  assert.ok(narrower.seat[0] < ring.seat[0]);
  thumb.width = 6;
  const wider: IHumanHandBranch = readHumanHandBranch(section, thumb);
  assert.ok(wider.radii[0]! > narrower.radii[0]!);
  thumb.soft = 10;
  assert.ok(readHumanHandBranch(section, thumb).radii[0]! > wider.radii[0]!);
});

function ellipse(): IAutoMovieHumanArmPrior.IThenar {
  return {
    b: 8,
    c: 0,
    width: 5,
    depth: 5,
    reach: 1,
    soft: 0.1,
    valley: 0,
    valleyWidth: 1,
    valleySpan: 1,
  };
}
