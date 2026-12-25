import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readHumanBustPointWidth } from "./readHumanBustPointWidth";

const NO_MARK: string = "no-mark";

interface IMoundSpec {
  readonly deg: number;
  readonly height: number;
  readonly spreadDeg?: number;
}

/**
 * Build a synthetic torso bust cross-section on an ellipse with lateral semi-axis `a`,
 * front/back semi-axis `b`, and independent left (`+x`) and right (`-x`) radial mounds.
 */
function buildBustSection(opts: {
  readonly a: number;
  readonly b: number;
  readonly maxAnteriorDeg?: number;
  readonly leftMound: IMoundSpec | null;
  readonly rightMound: IMoundSpec | null;
  readonly withChords?: boolean;
}): {
  readonly points: readonly IAutoMovieVector3[];
  readonly chords?: readonly (readonly [number, number])[];
} {
  const { a, b, maxAnteriorDeg = 89, leftMound, rightMound, withChords = true } = opts;
  const points: IAutoMovieVector3[] = [];
  const sampleAt = (side: 1 | -1, deg: number): IAutoMovieVector3 => {
    const rad: number = (deg * Math.PI) / 180;
    const base: number = 1 / AutoMovieGeometryMath.hypot(
      AutoMovieGeometryMath.cos(rad) / a,
      AutoMovieGeometryMath.sin(rad) / b,
    );
    const mound: IMoundSpec | null = side === 1 ? leftMound : rightMound;
    let bump: number = 0;
    if (mound !== null) {
      const spread: number = mound.spreadDeg ?? 10;
      const u: number = (deg - mound.deg) / spread;
      bump = mound.height * AutoMovieGeometryMath.exp(-0.5 * u * u);
    }
    const r: number = base + bump;
    return {
      x: side * r * AutoMovieGeometryMath.cos(rad),
      y: 0,
      z: r * AutoMovieGeometryMath.sin(rad),
    };
  };
  // Posterior semi-ellipse (deg from -180 to 0 in standard polar coordinates).
  for (let deg: number = -175; deg <= -5; deg += 10) {
    const rad: number = (deg * Math.PI) / 180;
    points.push({ x: a * AutoMovieGeometryMath.cos(rad), y: 0, z: b * AutoMovieGeometryMath.sin(rad) });
  }
  // Left anterior quadrant (0 .. maxAnteriorDeg).
  for (let deg: number = 0; deg <= maxAnteriorDeg; deg += 2) {
    points.push(sampleAt(1, deg));
  }
  // Right anterior quadrant (maxAnteriorDeg .. 0), omitting exact x = 0 so edges straddle the midline.
  for (let deg: number = maxAnteriorDeg; deg >= 0; deg -= 2) {
    points.push(sampleAt(-1, deg));
  }
  if (!withChords) return { points };
  const chords: [number, number][] = points.map((_p, i): [number, number] => [i, (i + 1) % points.length]);
  return { points, chords };
}

function expectedApexX(a: number, b: number, side: 1 | -1, mound: IMoundSpec): number {
  const rad: number = (mound.deg * Math.PI) / 180;
  const base: number = 1 / AutoMovieGeometryMath.hypot(
    AutoMovieGeometryMath.cos(rad) / a,
    AutoMovieGeometryMath.sin(rad) / b,
  );
  return side * (base + mound.height) * AutoMovieGeometryMath.cos(rad);
}

describe("readHumanBustPointWidth", (): void => {
  test("recovers the bust-point width when anterior samples stop short of 90 degrees", (): void => {
    const left: IMoundSpec = { deg: 55, height: 12 };
    const right: IMoundSpec = { deg: 55, height: 12 };
    const expected: number = expectedApexX(150, 100, 1, left) - expectedApexX(150, 100, -1, right);
    for (const withChords of [true, false]) {
      const section = buildBustSection({
        a: 150,
        b: 100,
        maxAnteriorDeg: 89,
        leftMound: left,
        rightMound: right,
        withChords,
      });
      const read: number | string = readHumanBustPointWidth(section, "female", NO_MARK);
      assert.equal(typeof read, "number", `withChords=${withChords}: got ${read}`);
      assert.ok(
        Math.abs((read as number) - expected) <= 1,
        `withChords=${withChords}: expected ${expected.toFixed(2)}, got ${(read as number).toFixed(2)}`,
      );
    }
  });

  test("reports noMark when either breast mound is deleted rather than doubling the surviving side", (): void => {
    const leftOnly = buildBustSection({
      a: 150,
      b: 100,
      leftMound: { deg: 55, height: 12 },
      rightMound: null,
    });
    const rightOnly = buildBustSection({
      a: 150,
      b: 100,
      leftMound: null,
      rightMound: { deg: 55, height: 12 },
    });
    assert.equal(readHumanBustPointWidth(leftOnly, "female", NO_MARK), NO_MARK);
    assert.equal(readHumanBustPointWidth(rightOnly, "female", NO_MARK), NO_MARK);
  });

  test("tracks a unilateral shift of one mound by the exact single-side apex delta", (): void => {
    const left: IMoundSpec = { deg: 55, height: 12 };
    const rightBase: IMoundSpec = { deg: 55, height: 12 };
    const rightShifted: IMoundSpec = { deg: 43, height: 12 };
    const sym = readHumanBustPointWidth(
      buildBustSection({ a: 150, b: 100, leftMound: left, rightMound: rightBase }),
      "female",
      NO_MARK,
    );
    const asym = readHumanBustPointWidth(
      buildBustSection({ a: 150, b: 100, leftMound: left, rightMound: rightShifted }),
      "female",
      NO_MARK,
    );
    assert.equal(typeof sym, "number");
    assert.equal(typeof asym, "number");
    const expectedDelta: number =
      expectedApexX(150, 100, -1, rightBase) - expectedApexX(150, 100, -1, rightShifted);
    const actualDelta: number = (asym as number) - (sym as number);
    assert.ok(expectedDelta > 15, `expected substantial unilateral shift, got ${expectedDelta}`);
    assert.ok(
      Math.abs(actualDelta - expectedDelta) <= 1.5,
      `unilateral shift delta: expected ${expectedDelta.toFixed(2)}, got ${actualDelta.toFixed(2)}`,
    );
  });

  test("returns noMark for male sections", (): void => {
    const section = buildBustSection({
      a: 150,
      b: 100,
      leftMound: { deg: 55, height: 12 },
      rightMound: { deg: 55, height: 12 },
    });
    assert.equal(readHumanBustPointWidth(section, "male", NO_MARK), NO_MARK);
  });
});
