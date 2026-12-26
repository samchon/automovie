import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { ConstructionConicFieldOracle } from "../../test/engine/construction/ConstructionConicFieldOracle";
import { bare } from "./bare";
import { radius } from "./radius";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("reads the ellipse polar jet", (): void => {
  for (const phi of [0.3, 1.7, 4]) {
    const jet = radius(bare(box, shoulders), phi);
    const expected = ConstructionConicFieldOracle.ellipse([3, 0, 0], [2, 0, 0], phi);
    assert.ok(Math.abs(jet[0] - expected[0]) < 1e-14 && Math.abs(jet[1] - expected[2]) < 1e-12 && Math.abs(jet[2] - expected[5]) < 1e-11);
  }
});

test("reads a round, a small tall and a large flat ellipse in closed form without turning inward", (): void => {
  for (const [a, b] of [[1, 1], [0.001, 0.008], [64000, 1000]] as const) {
    const section = bare({ extents: [a, b, a, b] }, shoulders);
    // The last digit of a phase moves the radius by up to half the aspect as many digits.
    const share: number = 64 * Number.EPSILON * Math.max(a / b, b / a);
    for (let i: number = 0; i < 16; i++) {
      const phi: number = (2 * Math.PI * (i + 0.37)) / 16;
      const [r, first, second] = radius(section, phi);
      const expected: number = 1 / AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.cos(phi) / a, AutoMovieGeometryMath.sin(phi) / b);
      assert.ok(Math.abs(r / expected - 1) <= share, `${a} by ${b} at ${phi}: ${r} vs ${expected}`);
      // r^2 + 2 r'^2 - r r'' is the polar curvature's numerator; it stays positive on a convex curve.
      const turn: number = r * r + 2 * first * first - r * second;
      assert.ok(turn >= -64 * Number.EPSILON * (r * r + 2 * first * first + Math.abs(r * second)), `${a} by ${b} at ${phi}`);
    }
    for (let g: number = 0; g < 4; g++)
      assert.equal(radius(section, (g * Math.PI) / 2)[0], g % 2 === 0 ? a : b);
  }
});

test("keeps the station tangent of the radius continuous across a circle", (): void => {
  // One-sided second-order differences of the ellipse correction agree as the
  // minor extent passes the major one.
  const angle: number = Math.PI / 16;
  function correctionAt(station: number): number {
    const section = bare({ extents: [1, 1 + station, 1, 1] }, shoulders);
    assert.equal(section.conics.failure, null, `admission ${station}`);
    return radius(section, angle)[0] - 1 / Math.hypot(Math.cos(angle), Math.sin(angle) / (1 + station));
  }
  for (const step of [1e-7, 5e-8, 2.5e-8]) {
    const middle: number = correctionAt(0);
    const left: number = (3 * middle - 4 * correctionAt(-step) + correctionAt(-2 * step)) / (2 * step);
    const right: number = (-3 * middle + 4 * correctionAt(step) - correctionAt(2 * step)) / (2 * step);
    assert.ok(Math.abs(left - right) <= (256 * Number.EPSILON) / step + 32 * step * step, `station tangent ${step}`);
  }
});

test("reads the limit jet at a vanishing negative phase of an asymmetric section", (): void => {
  const asymmetric = bare({ extents: [20, 20, 20, 20] }, [0.55, 0.4, 0.35, 0.25]);
  // The two shoulders meeting at phase 0 bound the curvature there.
  const kappa: number = Math.min(1 / (40 * (0.55 / (1 - 0.55)) ** 2), 1 / (40 * (0.25 / (1 - 0.25)) ** 2));
  const limit: number[] = [20, 0, 20 - 400 * kappa];
  for (const step of [1e-20, 1e-30, 1e-100])
    radius(asymmetric, -step).forEach((v: number, i: number): void => {
      assert.ok(Math.abs(v - limit[i]!) <= 1e-6 * 20, `negative phase ${step} component ${i}`);
    });
});

test("throws for a failed source", (): void => {
  assert.throws((): unknown => radius(bare(box, [0, E, E, E]), 0.3), /failed/);
});
