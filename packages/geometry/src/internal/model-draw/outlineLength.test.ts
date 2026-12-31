import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeSineCosine } from "../binary64/binary64Operations";
import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import { outlineLength } from "./outlineLength";

describe("outlineLength", (): void => {
  test("computes exact circular arc lengths for forward, reversed, zero and full turns", (): void => {
    const radius: number = 2.5;
    for (const [from, to, expected] of [
      [0, 90, radius * (Math.PI / 2) + Math.SQRT2 * radius],
      [90, 0, radius * (Math.PI / 2) + Math.SQRT2 * radius],
      [0, 180, radius * Math.PI + 2 * radius],
      [0, 360, 2 * Math.PI * radius],
      [45, 45, 0],
    ] as const) {
      const length: number = outlineLength([
        { center: { x: 1, y: -2 }, radii: { x: radius, y: radius }, from, to },
      ]);
      assert.ok(Math.abs(length - expected) <= 1e-12, `(${from}..${to}): ${length} vs ${expected}`);
    }
  });

  test("matches complete elliptic integral for full and quarter elliptic arcs", (): void => {
    const a: number = 3;
    const b: number = 2;
    const fullExpected: number = 4 * a * secondKind(1 - (b / a) ** 2);
    const fullGot: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: a, y: b }, from: 0, to: 360 },
    ]);
    assert.ok(Math.abs(fullGot - fullExpected) <= 1e-12);

    const quarterGot: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: a, y: b }, from: 0, to: 90 },
      { x: 0, y: 0 },
    ]);
    const quarterExpected: number = fullExpected / 4 + a + b;
    assert.ok(Math.abs(quarterGot - quarterExpected) <= 1e-10);
  });

  test("measures a fixed arc on its first call alone and reads its length unchanged", (): void => {
    let reads: number = 0;
    const arc = (counted: boolean) => ({
      center: { x: 0, y: 0 },
      radii: counted
        ? { get x(): number {
          ++reads;
          return 3;
        }, y: 2 }
        : { x: 3, y: 2 },
      from: 10,
      to: 200,
    });
    const [kept, other] = [arc(true), arc(false)];
    const fixed: NonNullable<Parameters<typeof outlineLength>[1]> = new Map([[kept, undefined]]);
    const expected: number = outlineLength([arc(false), { x: 0, y: 0 }, arc(false)]);
    assert.equal(outlineLength([kept, { x: 0, y: 0 }, other], fixed), expected);
    const measured: number = reads;
    assert.ok(measured > 0);
    assert.equal(outlineLength([kept, { x: 0, y: 0 }, other], fixed), expected);
    assert.equal(reads, measured);
    // An arc that was not named stays unkept.
    assert.deepEqual([...fixed.keys()], [kept]);
  });

  test("computes finite circular arc length at large radii without intermediate degree-product overflow", (): void => {
    const radius: number = 1e306;
    const got: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: radius, y: radius }, from: 0, to: 180 },
    ]);
    const expected: number = radius * Math.PI + 2 * radius;
    assert.ok(got < Infinity, `expected finite length, got ${got}`);
    assert.ok(Math.abs(got - expected) <= 1e-12 * expected, `${got} vs ${expected}`);

    // Radius 1e308 with subnormal degree span Number.MIN_VALUE must keep both arc and closing chord (~1.7246e-17).
    const tinyDeg: number = Number.MIN_VALUE;
    const expectedTiny: number = 2 * (1e308 * 2e-180) * ((tinyDeg * 5e179) * (Math.PI / 180));
    for (const [from, to] of [[0, tinyDeg], [tinyDeg, 0]] as const) {
      const tinyGot: number = outlineLength([
        { center: { x: 0, y: 0 }, radii: { x: 1e308, y: 1e308 }, from, to },
      ]);
      assert.ok(tinyGot > 0 && tinyGot < Infinity, `(${from}..${to}) got ${tinyGot}`);
      assert.ok(Math.abs(tinyGot - expectedTiny) <= 1e-12 * expectedTiny, `${tinyGot} vs ${expectedTiny}`);
    }
  });

  test("evaluates quarter-multiple and general elliptic arcs via closed-form elliptic integrals without adaptive quadrature", (): void => {
    const rad: number = Math.PI / 180;
    const oracle = (rx: number, ry: number, from: number, to: number): number => {
      const dir: Float64Array = new Float64Array(2);
      const major: number = Math.max(rx, ry);
      const { lengthMm } = measure(
        [
          {
            domain: { start: Math.min(from, to) * rad, end: Math.max(from, to) * rad },
            derivative: (t: number) => {
              writeSineCosine(t, dir, 0);
              return [-rx * dir[0]!, ry * dir[1]!, 0];
            },
          },
        ],
        major * 1e-14,
        false,
      );
      return lengthMm;
    };

    for (const [rx, ry, from, to] of [
      [4, 1.5, 0, 90],
      [4, 1.5, 90, 270],
      [4, 1.5, 17, 143],
      [1.5, 4, 210, 35],
      [5, 4.95, 12, 317],
      [10, 1e-3, 5, 85],
      [10, 1e-3, 0, 180],
      [3, 0, 15, 75],
    ] as const) {
      let rxReads: number = 0;
      const radii = {
        get x(): number {
          ++rxReads;
          return rx;
        },
        y: ry,
      };
      const got: number = outlineLength([
        { center: { x: 0, y: 0 }, radii, from, to },
      ]);
      const dir: Float64Array = new Float64Array(2);
      writeSineCosine(from * rad, dir, 0);
      const sx: number = rx * dir[1]!;
      const sy: number = ry * dir[0]!;
      writeSineCosine(to * rad, dir, 0);
      const ex: number = rx * dir[1]!;
      const ey: number = ry * dir[0]!;
      const chord: number = Math.hypot(sx - ex, sy - ey);
      const expected: number = oracle(rx, ry, from, to) + chord;
      const major: number = Math.max(rx, ry);
      assert.ok(
        Math.abs(got - expected) <= 1e-12 * major,
        `(${rx},${ry}) [${from}..${to}]: ${got} vs ${expected}`,
      );
      // Pre-fix adaptive quadrature reads radii.x >= 28 times (and >= 100 on eccentric arcs).
      assert.ok(rxReads <= 4, `expected <= 4 radii.x reads for (${rx},${ry}) [${from}..${to}], got ${rxReads}`);
    }

    // Subnormal elliptic arc at huge radius preserves nonzero scaled arc + chord.
    const tinyDeg: number = Number.MIN_VALUE;
    const tinyElliptic: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: 1e308, y: 0.5e308 }, from: 0, to: tinyDeg },
    ]);
    const expectedTiny: number = 2 * (0.5e308 * 2e-180) * ((tinyDeg * 5e179) * rad);
    assert.ok(tinyElliptic > 0 && tinyElliptic < Infinity, `got ${tinyElliptic}`);
    assert.ok(Math.abs(tinyElliptic - expectedTiny) <= 1e-12 * expectedTiny, `${tinyElliptic} vs ${expectedTiny}`);
  });

  test("handles extreme-ratio ellipses without m > 1, huge-radius short arcs without overflow, and line-ellipse speed zeros", (): void => {
    // 1. Radii (5, 5e-12): m = ((major - minor)/major)*(1 + minor/major) rounded > 1 in binary64.
    for (const [from, to, expectedArc] of [
      [0, 360, 20],
      [0, 90, 5],
      [10, 80, 5 * (Math.cos(10 * Math.PI / 180) - Math.cos(80 * Math.PI / 180))],
    ] as const) {
      const len: number = outlineLength([
        { center: { x: 0, y: 0 }, radii: { x: 5, y: 5e-12 }, from, to },
      ]);
      assert.ok(len < Infinity && len >= expectedArc - 1e-10, `(${from}..${to}) got ${len}`);
    }

    // 2. Huge radii (1e308, 5e307) on short arc [90, 90.00001] must not overflow s0 + s1 before multiplying by width.
    const hugeShort: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: 1e308, y: 5e307 }, from: 90, to: 90.00001 },
    ]);
    const expectedHugeShort: number = 2 * 1e308 * (0.00001 * Math.PI / 180);
    assert.ok(hugeShort < Infinity, `expected finite length, got ${hugeShort}`);
    assert.ok(
      Math.abs(hugeShort - expectedHugeShort) <= 1e-6 * expectedHugeShort,
      `${hugeShort} vs ${expectedHugeShort}`,
    );

    // 3. Line ellipse (1, 0) crossing speed zero at t = 0 on [-4e-7, 4e-7] rad has zero chord and exact arc 2*(1 - cos a).
    const aRad: number = 4e-7;
    const aDeg: number = aRad * (180 / Math.PI);
    const lineGot: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: 1, y: 0 }, from: -aDeg, to: aDeg },
    ]);
    const lineExpected: number = 4 * Math.sin(aRad / 2) * Math.sin(aRad / 2);
    assert.ok(
      Math.abs(lineGot - lineExpected) <= 1e-10 * lineExpected,
      `line ellipse across speed zero: ${lineGot} vs ${lineExpected}`,
    );
  });
});
