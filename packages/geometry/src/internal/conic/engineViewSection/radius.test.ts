import assert from "node:assert/strict";
import { test } from "vitest";

import { ConstructionConicFieldOracle } from "../../test/engine/construction/ConstructionConicFieldOracle";
import { bare } from "./bare";
import { of } from "./of";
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

test("reads ellipses of any aspect, orientation and scale on their implicit curve without turning inward", (): void => {
  for (const aspect of [1, 2, 4, 8, 16, 32, 64])
    for (const swap of [false, true])
      for (const scale of [0.001, 1, 1000]) {
        const a: number = scale * (swap ? aspect : 1);
        const b: number = scale * (swap ? 1 : aspect);
        const label: string = `aspect ${aspect} swap ${swap} scale ${scale}`;
        const section = of({ extents: [a, b, a, b] }, shoulders);
        let radiusError: number = 0;
        let implicitError: number = 0;
        let inverted: number = 0;
        for (let i: number = 0; i < 512; i++) {
          const phi: number = (2 * Math.PI * (i + 0.37)) / 512;
          const [r, first, second] = radius(section, phi);
          const cosine: number = Math.cos(phi);
          const sine: number = Math.sin(phi);
          radiusError = Math.max(radiusError, Math.abs(r - 1 / Math.hypot(cosine / a, sine / b)));
          implicitError = Math.max(implicitError, Math.abs(((r * cosine) / a) ** 2 + ((r * sine) / b) ** 2 - 1));
          // r^2 + 2 r'^2 - r r'' is the polar curvature's numerator; it stays positive on a convex curve.
          const turn: number = r * r + 2 * first * first - r * second;
          if (turn < -64 * Number.EPSILON * (r * r + 2 * first * first + Math.abs(r * second))) inverted++;
        }
        assert.ok(radiusError <= 1e-7 * Math.min(a, b), `${label} radius`);
        assert.ok(implicitError <= 3e-7, `${label} implicit`);
        assert.equal(inverted, 0, `${label} inward`);
        for (let g: number = 0; g < 4; g++)
          assert.ok(
            Math.abs(radius(section, (g * Math.PI) / 2)[0] - (g % 2 === 0 ? a : b)) <= 64 * Number.EPSILON * Math.max(a, b),
            `${label} extreme ${g}`,
          );
        assert.deepStrictEqual([section.box.extents[0], section.box.extents[1]], [a, b], `${label} input extents`);
        assert.ok(section.shoulders.every((r: number): boolean => r === E), `${label} input shoulders`);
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
