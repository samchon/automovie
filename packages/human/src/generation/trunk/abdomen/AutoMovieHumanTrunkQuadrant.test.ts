import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieHumanTrunkQuadrant } from "./AutoMovieHumanTrunkQuadrant";

type P = readonly number[];

const near = (a: P, b: P, eps: number): boolean => a.every((x: number, k: number): boolean => nclose(x, b[k]!, eps));
const flat = (): [number, number, number] => [0, 0, 0];

/** An elliptic section: front depth 90, back depth 60, half width 150 about x = 20. */
const SECTION: IAutoMovieHumanTrunkSection = {
  y: 1200,
  width: 150,
  middle: 20,
  front: 110,
  back: -40,
  squareFront: 2,
  squareBack: 2,
  anterior: 0,
  foldFront: flat,
  foldBack: flat,
};

/** Central differences of a vector function of one variable. */
function differences(f: (t: number) => P, t: number, h: number): [number[], number[]] {
  const [m, o, p] = [f(t - h), f(t), f(t + h)];
  return [o.map((_, k) => (p[k]! - m[k]!) / (2 * h)), o.map((_, k) => (p[k]! - 2 * o[k]! + m[k]!) / (h * h))];
}

/**
 * The trunk section's quadrant mathematics.
 *
 * Scenarios:
 *
 * 1. The quadrant lies on its superellipse and carries its own slope and
 *    bend; for n = 2 it is the unit circle's.
 * 2. A guide on an elliptic quadrant stands on the ellipse with its tangent
 *    in the side's direction of travel and the ellipse's own curvature toward
 *    the section's middle.
 * 3. A quarter circle measures its arc, in either order.
 * 4. A sector meets both guides' jets at their speeds, and its displaced
 *    derivatives are those of the displaced point.
 * 5. The reflection negates z and reverses travel, and twice restores the jet.
 */
describe("AutoMovieHumanTrunkQuadrant", (): void => {
  test("lies on its superellipse with its own slope and bend", (): void => {
    for (const zeta of [0.3, 0.8]) {
      const root: number = Math.sqrt(1 - zeta * zeta);
      assert.ok(near(AutoMovieHumanTrunkQuadrant.quadrant(zeta, 2), [root, -zeta / root, -1 / (root * root * root)], 1e-12));
    }
    const n: number = 4.5;
    const at = (z: number): P => [AutoMovieHumanTrunkQuadrant.quadrant(z, n)[0]];
    for (const zeta of [0.25, 0.6, 0.9]) {
      const [xi, d1, d2] = AutoMovieHumanTrunkQuadrant.quadrant(zeta, n);
      assert.ok(nclose(AutoMovieGeometryMath.pow(zeta, n) + AutoMovieGeometryMath.pow(xi, n), 1, 1e-12));
      const [[slope], [bend]] = differences(at, zeta, 1e-4);
      assert.ok(nclose(d1, slope!, 1e-6) && nclose(d2, bend!, 1e-4));
    }
  });

  test("stands a guide on the ellipse with its curvature", (): void => {
    for (const [side, depth, run] of [["front", 90, 1], ["back", 60, -1]] as const) {
      const sign: number = side === "front" ? 1 : -1;
      for (const theta of [0.2, 0.7, 1.2]) {
        // The ellipse (middle + sign D cos theta, W sin theta).
        const [D, W] = [depth, 150];
        const jet: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.onQuadrant(SECTION, side, Math.sin(theta), false);
        assert.ok(near(jet.point, [20 + sign * D * Math.cos(theta), W * Math.sin(theta)], 1e-9));
        const velocity: number[] = [-sign * D * Math.sin(theta), W * Math.cos(theta)].map((v: number): number => run * v);
        const speed: number = Math.hypot(...velocity);
        assert.ok(near(jet.tangent, velocity.map((v: number): number => v / speed), 1e-9));
        const kappa: number = (D * W) / AutoMovieGeometryMath.pow(D * D * Math.sin(theta) ** 2 + W * W * Math.cos(theta) ** 2, 1.5);
        assert.ok(nclose(Math.hypot(...jet.curvature), kappa, 1e-9));
        const inward: number[] = [20 - jet.point[0]!, -jet.point[1]!];
        assert.ok(jet.curvature[0]! * inward[0]! + jet.curvature[1]! * inward[1]! > 0);
      }
    }
  });

  test("evaluates only the two ordinate powers at each chord vertex", (): void => {
    const section = { ...SECTION, squareFront: 2.35 };
    const pow = vi.spyOn(AutoMovieGeometryMath, "pow");
    try {
      const arc = AutoMovieHumanTrunkQuadrant.arclength(section, "front", 0, 1);
      assert.equal(pow.mock.calls.length, 2 * 129);
      let previous = SECTION.front;
      let lateral = 0;
      let expected = 0;
      for (let i = 1; i <= 128; i++) {
        const zeta = 1 - (1 - i / 128) ** 2;
        const x = section.middle + (section.front - section.middle) *
          AutoMovieHumanTrunkQuadrant.quadrant(zeta, section.squareFront)[0];
        const z = section.width * zeta;
        expected += Math.hypot(x - previous, z - lateral);
        previous = x;
        lateral = z;
      }
      assert.equal(arc, expected);
    } finally {
      pow.mockRestore();
    }
  });

  test("measures a quarter circle's arc", (): void => {
    const circle: IAutoMovieHumanTrunkSection = { ...SECTION, front: SECTION.middle + 150 };
    const quarter: number = AutoMovieHumanTrunkQuadrant.arclength(circle, "front", 0, 1);
    assert.ok(Math.abs(quarter - (Math.PI * 150) / 2) < 1e-4 * quarter);
    const sixth: number = AutoMovieHumanTrunkQuadrant.arclength(circle, "front", 0.5, 0);
    assert.ok(Math.abs(sixth - (Math.PI * 150) / 6) < 1e-4 * sixth);
    assert.equal(sixth, AutoMovieHumanTrunkQuadrant.arclength(circle, "front", 0, 0.5));
  });

  test("joins two guides by a sector and carries a displacement", (): void => {
    const a: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.onQuadrant(SECTION, "front", 0.3, false);
    const b: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.onQuadrant(SECTION, "front", 0.8, false);
    const [t0, t1] = [0.2, 0.9];
    const speeds = [120, 85] as const;
    for (const [t, jet, speed] of [[t0, a, speeds[0]], [t1, b, speeds[1]]] as const) {
      const [p, d1, d2] = AutoMovieHumanTrunkQuadrant.sector(a, b, t0, t1, speeds, t, null);
      assert.ok(near(p, jet.point, 1e-9));
      assert.ok(near(d1, jet.tangent.map((v: number): number => speed * v), 1e-9));
      assert.ok(near(d2, jet.curvature.map((v: number): number => speed * speed * v), 1e-7));
    }
    const shift = (z: number): [number, number, number] => [0.002 * z * z, 0.004 * z, 0.004];
    const shifted = (t: number): P => AutoMovieHumanTrunkQuadrant.sector(a, b, t0, t1, speeds, t, shift)[0];
    for (const t of [0.35, 0.6]) {
      const [, d1, d2] = AutoMovieHumanTrunkQuadrant.sector(a, b, t0, t1, speeds, t, shift);
      const [slope, bend] = differences(shifted, t, 1e-4);
      assert.ok(near(d1, slope, 1e-4));
      assert.ok(near(d2, bend, 1e-1));
    }
  });

  test("reflects the left side onto the right", (): void => {
    const jet: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.onQuadrant(SECTION, "back", 0.45, false);
    const right: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.reflect(jet);
    assert.ok(near(right.point, [jet.point[0]!, -jet.point[1]!], 0));
    assert.ok(near(right.tangent, [-jet.tangent[0]!, jet.tangent[1]!], 0));
    assert.ok(near(right.curvature, [jet.curvature[0]!, -jet.curvature[1]!], 0));
    const back: IAutoMovieArcLengthJet = AutoMovieHumanTrunkQuadrant.reflect(right);
    assert.ok(near(back.point, jet.point, 0) && near(back.tangent, jet.tangent, 0) && near(back.curvature, jet.curvature, 0));
  });
});
