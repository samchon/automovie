import { nclose } from "@automovie/config";
import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type { IAutoMovieHumanConicSection } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../surface/AutoMovieHumanConicSection";
import { AutoMovieHumanNativeSiteSection } from "../surface/AutoMovieHumanNativeSiteSection";
import { AutoMovieHumanNativeGirthClosure } from "./AutoMovieHumanNativeGirthClosure";

describe("Taut tape of a cardinal section", (): void => {
  const layout: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.bilateral(0);
  const shoulder: number = Math.SQRT2 - 1;

  test("closing an exact circle leaves its input and fullness unchanged", (): void => {
    const values: readonly number[] = Object.freeze([100, 0, 100, -100, shoulder, shoulder]);
    const target: number = 200 * Math.PI;
    const closed: AutoMovieHumanNativeGirthClosure.IClosed =
      AutoMovieHumanNativeGirthClosure.solve(values, layout, target);
    assert.equal(closed.fullness, 0);
    assert.equal(closed.values, values);
    assert.ok(Math.abs(closed.tape - target) < 1e-10);
  });

  test("the site moves all four reaches before solving the new tape", (): void => {
    const values: readonly number[] = Object.freeze([50, 0, 50, -50, 0.3, 0.3]);
    const changed: AutoMovieHumanNativeSiteSection.ISolved =
      AutoMovieHumanNativeSiteSection.solve(values, layout, {
        centre: [0, 0],
        from: { front: 50, back: 50, lateral: 50, medial: 50 },
        to: { front: 75, back: 75, lateral: 75, medial: 75 },
        girth: 150 * Math.PI,
      });
    assert.deepEqual(changed.values.slice(0, 4), [75, 0, 75, -75]);
    assert.ok(Math.abs(changed.values[4]! - shoulder) < 1e-11);
    assert.equal(changed.values[4], changed.values[5]);
  });

  test("an independent elliptical perimeter recovers the ellipse shoulder", (): void => {
    // Integrating the binomial series for the ellipse speed leaves only
    // equal Fourier orders: pi(a+b) sum binom(1/2,k)^2 ((a-b)/(a+b))^(2k).
    // Here the ratio is below 0.3, so the tail after 32 terms is < 1e-16.
    let term: number = 1;
    let sum: number = 1;
    for (let k: number = 1; k < 32; ++k) {
      term *= (((1.5 - k) * 140) / (k * 260)) ** 2;
      sum += term;
    }
    const target: number = 260 * Math.PI * sum;
    const closed: AutoMovieHumanNativeGirthClosure.IClosed = AutoMovieHumanNativeGirthClosure.solve(
      [200, 0, 60, -200, 0.3, 0.3], layout, target,
    );
    assert.deepEqual(closed.values.slice(0, 4), [200, 0, 60, -200]);
    assert.ok(Math.abs(closed.values[4]! - shoulder) < 1e-11);
    assert.equal(closed.values[4], closed.values[5]);
    assert.ok(Math.abs(closed.tape - target) < 1e-9);
  });

  test("asymmetric contacts preserve the four analytic parabolic lengths", (): void => {
    const limb: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.limb(0);
    const values: number[] = [70, 10, 3, 50, -60, 10, -7, -35, 0.5, 0.5, 0.5, 0.5];
    const target: number =
      parabola(67, 40) + parabola(63, 40) +
      parabola(53, 45) + parabola(77, 45);
    const tape: number = AutoMovieHumanNativeGirthClosure.tape(values, limb);
    assert.ok(Math.abs(tape - target) < 1e-10);
    const closed: AutoMovieHumanNativeGirthClosure.IClosed =
      AutoMovieHumanNativeGirthClosure.solve(values, limb, target);
    assert.equal(closed.values, values);
  });

  test("a thin quarter resolves the short tangent on both sides of the inverse", (): void => {
    for (const a of [0.1, 1, 3, 5]) {
      const target: number = 4 * parabola(a, 100);
      const values: number[] = [a, 0, 100, -a, 0.5, 0.5];
      const tape: number = AutoMovieHumanNativeGirthClosure.tape(values, layout);
      assert.ok(Math.abs(tape - target) < 1e-10);
      assert.equal(AutoMovieHumanNativeGirthClosure.solve(values, layout, target).values, values);
      for (const start of [0.3, 0.7]) {
        const closed: AutoMovieHumanNativeGirthClosure.IClosed =
          AutoMovieHumanNativeGirthClosure.solve([a, 0, 100, -a, start, start], layout, target);
        assert.ok(Math.abs(closed.tape - target) < 1e-10);
        assert.equal(AutoMovieHumanNativeGirthClosure.tape(closed.values, layout), closed.tape);
        // Conditioning deteriorates as the shorter leg approaches zero.
        assert.ok(Math.abs(closed.values[4]! - 0.5) < 1e-10);
        assert.equal(closed.values[4], closed.values[5]);
      }
    }
  });

  test("a taut tape bridges a groove even as its bottom moves inward", (): void => {
    const grooved: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.featured(
      AutoMovieHumanConicSection.limb(0),
      [{
        after: 0,
        anchors: [
          { kind: "f", feature: "concave" },
          { kind: "f", feature: "concave" },
        ],
      }],
    );
    // The two contacts are (80,40) and (40,80). The middle control
    // (40,40) puts the entire intervening arc behind their chord.
    function groove(share: number): number[] {
      return [
        100, 0, 0.3, 10 * Math.SQRT2, Math.PI / 4,
        4 / 7, 10 * Math.SQRT2, -Math.PI / 4,
        0, 100, -100, 0, 0, -100, 0.4, share, 0.4, 0.4, 0.4, 0.4,
      ];
    }
    const shallow: number[] = groove(0.2);
    const deep: number[] = groove(0.8);
    // At 45° the two contours pass through (56,56) and (44,44). The
    // contact chord still passes through (60,60) in both cases.
    function valley(fields: number[]): number {
      return AutoMovieGeometryViewChain.radius(
        AutoMovieHumanConicSection.chain(fields, grooved),
        Math.PI / 4,
      );
    }
    assert.ok(nclose(valley(shallow), 56 * Math.SQRT2, 1e-11));
    assert.ok(nclose(valley(deep), 44 * Math.SQRT2, 1e-11));
    const tape: number = AutoMovieHumanNativeGirthClosure.tape(shallow, grooved);
    assert.equal(AutoMovieHumanNativeGirthClosure.tape(deep, grooved), tape);
    assert.equal(AutoMovieHumanNativeGirthClosure.solve(deep, grooved, tape).values, deep);
    // The four-reach site law cannot transport a free feature's location.
    assert.throws((): void => {
      AutoMovieHumanNativeSiteSection.solve(deep, grooved, {
        centre: [0, 0],
        from: { front: 100, back: 100, lateral: 100, medial: 100 },
        to: { front: 120, back: 100, lateral: 100, medial: 100 },
        girth: tape,
      });
    }, /anchor of kind f/);
  });

  test("invalid and unreachable measurements cannot produce a solved section", (): void => {
    const values: number[] = [100, 0, 100, -100, shoulder, shoulder];
    for (const target of [NaN, Infinity, 0, -1, 500, 800])
      assert.throws((): void => {
        AutoMovieHumanNativeGirthClosure.solve(values, layout, target);
      });
  });

  test("a reflected half and its explicit four contacts give the same tape", (): void => {
    const half: number[] = [60, 8, 40, -30, 0.3, 0.7];
    const full: number[] = [60, 0, 8, 40, -30, 0, 8, -40, 0.3, 0.7, 0.7, 0.3];
    const limb: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.limb(0);
    const target: number = AutoMovieHumanNativeGirthClosure.tape(full, limb);
    assert.equal(AutoMovieHumanNativeGirthClosure.tape(half, layout), target);
    const solved: AutoMovieHumanNativeGirthClosure.IClosed =
      AutoMovieHumanNativeGirthClosure.solve(half, layout, target);
    assert.equal(solved.values, half);
  });

  test("both saturation plateaus admit their boundary and reject excess", (): void => {
    const original: number[] = [60, 8, 40, -30, 0.16, 0.97];
    const copy: number[] = AutoMovieHumanNativeGirthClosure.shift(original, layout, -0);
    assert.notEqual(copy, original);
    assert.deepEqual(copy, original);
    for (const sign of [-1, 1]) {
      const fields: number[] = AutoMovieHumanNativeGirthClosure.shift(original, layout, sign * 20);
      const target: number = AutoMovieHumanNativeGirthClosure.tape(fields, layout);
      const solution: AutoMovieHumanNativeGirthClosure.IClosed =
        AutoMovieHumanNativeGirthClosure.solve(original, layout, target);
      assert.ok(Math.abs(solution.tape - target) < 1e-10);
      assert.deepEqual(solution.values.slice(0, 4), original.slice(0, 4));
      assert.throws((): void => {
        AutoMovieHumanNativeGirthClosure.solve(original, layout, target + sign);
      });
    }
  });

  test("near a saturation plateau a reachable interior tape still has an inverse", (): void => {
    // Leave a narrow but representable gap to either shoulder limit. A
    // false-position search alone can spend its whole budget on the flat.
    const a: number = 3;
    for (const share of [0.030000001, 0.849999999]) {
      const target: number = AutoMovieHumanNativeGirthClosure.tape(
        [a, 0, 100, -a, share, share], layout,
      );
      const closed: AutoMovieHumanNativeGirthClosure.IClosed =
        AutoMovieHumanNativeGirthClosure.solve([a, 0, 100, -a, 0.3, 0.3], layout, target);
      assert.ok(Math.abs(closed.tape - target) < 1e-10);
      assert.ok(Math.abs(closed.values[4]! - share) < 1e-10);
      assert.equal(closed.tape, AutoMovieHumanNativeGirthClosure.tape(closed.values, layout));
    }
  });

  test("splitting a circle into eight rational arcs preserves its perimeter", (): void => {
    const nested: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.bilateral(1);
    // A circular arc of half-angle alpha has weight cos(alpha). The split
    // point is the old angular midpoint, at its parent's shoulder share.
    const w: number = Math.cos(Math.PI / 8);
    const child: number = w / (1 + w);
    const values: number[] = [100, shoulder, 0, 100, shoulder, -100, child, child, child, child];
    const target: number = 200 * Math.PI;
    assert.ok(Math.abs(AutoMovieHumanNativeGirthClosure.tape(values, nested) - target) < 1e-10);
    const smaller: number[] = AutoMovieHumanNativeGirthClosure.shift(values, nested, -0.6);
    const closed: AutoMovieHumanNativeGirthClosure.IClosed =
      AutoMovieHumanNativeGirthClosure.solve(smaller, nested, target);
    assert.ok(Math.abs(closed.fullness - 0.6) < 1e-11);
    assert.ok(Math.abs(closed.tape - target) < 1e-10);
  });

  test("scaling a nested section scales its measured tape", (): void => {
    const nested: IAutoMovieHumanConicSection.ILayout = AutoMovieHumanConicSection.bilateral(1);
    const values: number[] = [100, 0.4, 0, 100, 0.4, -100, 0.3, 0.3, 0.3, 0.3];
    const original: number = AutoMovieHumanNativeGirthClosure.tape(values, nested);
    const enlarged: number[] = [200, 0.4, 0, 200, 0.4, -200, 0.3, 0.3, 0.3, 0.3];
    assert.ok(original > 400 * Math.SQRT2 && original < 800);
    assert.equal(AutoMovieHumanNativeGirthClosure.tape(enlarged, nested), 2 * original);
    assert.equal(
      AutoMovieHumanNativeGirthClosure.solve(values, nested, original).values,
      values,
    );
  });
});

/** Integral of 2 hypot(a t, b(1-t)) from zero to one for a unit middle weight. */
function parabola(a: number, b: number): number {
  const c: number = Math.hypot(a, b);
  return (
    (a * a * a + b * b * b) / (c * c) +
    (a * a * b * b * (Math.asinh(a / b) + Math.asinh(b / a))) / (c * c * c)
  );
}
