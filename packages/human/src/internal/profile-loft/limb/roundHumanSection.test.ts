import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundHumanSection } from "./roundHumanSection";
import { tapeHumanSkin } from "./tapeHumanSkin";

const [ACROSS, AHEAD]: [number, number] = [140, 100];

const draw = (square: number): [number, number][] => Array.from({ length: 360 }, (_, i) => {
  const turn: number = i * Math.PI / 180;
  const radius: number = roundHumanSection(square)(AutoMovieGeometryMath.cos(turn) / ACROSS, AutoMovieGeometryMath.sin(turn) / AHEAD);
  return [radius * AutoMovieGeometryMath.cos(turn), radius * AutoMovieGeometryMath.sin(turn)];
});
const long = (points: readonly (readonly [number, number])[]): number =>
  points.reduce((sum, [x, y], i) => sum + AutoMovieGeometryMath.hypot(x - points.at(i - 1)![0], y - points.at(i - 1)![1]), 0);

describe("the outline of a section", (): void => {
  test("keeps the superellipse within 0.01 mm between axes and through the corner", (): void => {
    // At equal normalized coordinates the diagonal meets the unit Lamé curve at
    // (1 + square) / sqrt(2). Solve its implicit equation by bracketing the ray
    // between the inscribed ellipse and the bounding box, even for near-box shapes.
    for (const square of [0.001, 0.414 / 64, 0.075, 0.21, 0.339999, 0.34, 0.340001, 0.35, 0.407, 0.4139, Math.SQRT2 - 1 - 1e-10]) {
      const radius = roundHumanSection(square);
      const power: number = -1 / Math.log2((1 + square) / Math.SQRT2);
      let worst: number = 0;
      for (const [breadth, depth] of [[40, 40], [140, 100], [210, 85], [160, 160]] as const) {
        for (let i: number = 0; i <= 128; ++i) {
          const u: number = i / 128;
          const length: number = Math.hypot(breadth, depth * u);
          const x: number = 1 / length;
          const y: number = u / length;
          let low: number = 1 / Math.hypot(x, y);
          let high: number = length;
          while (high - low > 1e-10) {
            const mid: number = (low + high) / 2;
            if ((mid * x) ** power + (mid * y) ** power > 1) high = mid;
            else low = mid;
          }
          for (const value of [radius(x, y), radius(-y, x)])
            worst = Math.max(worst, Math.abs(value - low), Math.abs(value - high));
        }
      }
      assert.ok(worst <= 0.01, `corner share ${square}, radial error ${worst} mm`);
      assert.equal(radius(Number.MIN_VALUE, 1 / 160), 160);
      assert.equal(radius(1 / 160, -Number.MIN_VALUE), 160);
    }
  });

  test("keeps the original 160 mm ray halfway between neighbouring section samples", (): void => {
    const radius = roundHumanSection(0.414 / 64);
    // Independent root of (r / 160)^p + (r / 10240)^p = 1, p = 2.03791491171407.
    assert.ok(Math.abs(radius(1 / 160, 1 / 10240) - 159.98363087971952) <= 0.01);
  });

  test("a wide section keeps its tape near the transition to steep corners", (): void => {
    // The exact section is convex. Sum its 360 chords directly so the
    // measurement includes neither quadrature error nor a second hull.
    for (const square of [0.33734375, 0.34, 0.341]) {
      const p: number = -1 / Math.log2((1 + square) / Math.SQRT2);
      const radius = roundHumanSection(square);
      const rays: number[] = [];
      const points = Array.from({ length: 360 }, (_, i): [number, number] => {
        const turn: number = i * Math.PI / 180;
        const c: number = Math.cos(turn);
        const s: number = Math.sin(turn);
        rays.push(radius(c / 210, s / 85));
        const r: number = (Math.abs(c / 210) ** p + Math.abs(s / 85) ** p) ** (-1 / p);
        return [r * c, r * s];
      });
      const error: number = tapeHumanSkin(rays) - long(points);
      assert.ok(Math.abs(error) <= 0.01, `corner share ${square}, tape error ${error} mm`);
    }
  });

  test.each([-0.2, 0, 0.1, 0.2, 0.35])("keeps its breadth and depth with corners of %s", (square): void => {
    const points: [number, number][] = draw(square);
    assert.ok(Math.abs(Math.max(...points.map(([x]) => x)) - ACROSS) < 1e-9);
    assert.ok(Math.abs(Math.max(...points.map(([, y]) => y)) - AHEAD) < 1e-9);
  });

  test("stands out by its share where both axes count alike", (): void => {
    for (const square of [-0.2, 0.05, 0.2, 0.35])
      assert.ok(Math.abs(roundHumanSection(square)(0.01, 0.01) / roundHumanSection(0)(0.01, 0.01) - 1 - square) < 1e-12);
  });

  test("stands in the same way however broad the section is", (): void => {
    const share = (across: number, ahead: number): number => roundHumanSection(-0.2)(across, ahead) / roundHumanSection(0)(across, ahead);
    for (const [across, ahead] of [[3, 4], [4, 3], [1, 5]] as const)
      assert.ok(Math.abs(share(across, ahead) - share(across / 7, ahead / 7)) < 1e-12 && share(across, ahead) > 0.8);
    // Nowhere farther in than where both axes count alike, on a section twice as broad as deep too.
    const least: number = Math.min(...Array.from({ length: 91 }, (_, i) => share(AutoMovieGeometryMath.cos(i * Math.PI / 180) / 2, AutoMovieGeometryMath.sin(i * Math.PI / 180))));
    assert.ok(Math.abs(least - 0.8) < 1e-3, `${least}`);
  });

  test("grows with its corners all the way, and passes over an ellipse without a jump", (): void => {
    const tapes: number[] = [-1e-6, 1e-6, 0.1, 0.2, 0.3, 0.35].map((square) => long(draw(square)));
    assert.ok(tapes[1]! - tapes[0]! < 1e-3);
    for (let i: number = 1; i < tapes.length; ++i) assert.ok(tapes[i]! > tapes[i - 1]!);
  });
});
