import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose, vclose } from "@automovie/config";

import type { IAutoMovieArcLengthJet, IAutoMovieHumanSeam } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanSeam } from "./AutoMovieHumanSeam";

type Vector = [number, number, number];

function close(a: readonly number[], b: readonly number[], eps: number): boolean {
  return vclose({ x: a[0]!, y: a[1]!, z: a[2]! }, { x: b[0]!, y: b[1]!, z: b[2]! }, eps);
}

/**
 * The latitude circle at `w` on a sphere of radius `R`, as the owner's jet of
 * `P(t, w) = R (cos w cos t, cos w sin t, sin w)` at longitude `t`.
 */
function sphere(R: number, t: number, w: number): IAutoMovieHumanSeam.ISurfaceJet {
  const [ct, st, cw, sw] = [Math.cos(t), Math.sin(t), Math.cos(w), Math.sin(w)];
  return {
    point: [R * cw * ct, R * cw * st, R * sw],
    along: [-R * cw * st, R * cw * ct, 0],
    alongSecond: [-R * cw * ct, -R * cw * st, 0],
    across: [-R * sw * ct, -R * sw * st, R * cw],
    acrossSecond: [-R * cw * ct, -R * cw * st, -R * sw],
    twist: [R * sw * st, -R * sw * ct, 0],
  };
}

/**
 * The seam mathematics joining divided parts of the skin.
 *
 * Scenarios:
 *
 * 1. A circle's published tangent and curvature vector do not depend on how
 *    its parameter runs, and a neighbour's copy at any speed and tangential
 *    acceleration meets it exactly; a negative speed is refused.
 * 2. The quintic span reproduces any polynomial of degree five from its two
 *    end jets and holds the end values outside the span; the cubic column
 *    reproduces any cubic.
 * 3. A ribbon leaving a sphere across a latitude meets it with no gap, no
 *    normal angle and no jump of normal curvature, a folded ribbon reads a
 *    half turn, and a bent one reads its added normal curvature.
 * 4. Mirroring both sides of a seam leaves its readings unchanged, and
 *    mirroring twice restores the jet.
 * 5. A direction squared to a curve in a skewed chart metric is orthogonal
 *    to it in that metric and keeps its side.
 * 6. Each continuity order judges only its own readings.
 */
describe("AutoMovieHumanSeam", (): void => {
  test("publishes a circle's curvature free of its parameter and copies it at any speed", (): void => {
    const R: number = 40;
    const angle: number = 0.7;
    const expected: Vector = [-Math.cos(angle) / R, -Math.sin(angle) / R, 0];
    // The same point through two parameters: angle = 3 t, and angle = t^2 at t = sqrt(0.7).
    const uniform: IAutoMovieArcLengthJet = AutoMovieHumanSeam.publish(
      [R * Math.cos(angle), R * Math.sin(angle), 0],
      [-3 * R * Math.sin(angle), 3 * R * Math.cos(angle), 0],
      [-9 * R * Math.cos(angle), -9 * R * Math.sin(angle), 0],
    );
    const t: number = Math.sqrt(angle);
    const rate: number = 2 * t;
    const accelerating: IAutoMovieArcLengthJet = AutoMovieHumanSeam.publish(
      uniform.point,
      [-rate * R * Math.sin(angle), rate * R * Math.cos(angle), 0],
      [
        -rate * rate * R * Math.cos(angle) - 2 * R * Math.sin(angle),
        -rate * rate * R * Math.sin(angle) + 2 * R * Math.cos(angle),
        0,
      ],
    );
    for (const jet of [uniform, accelerating]) {
      assert.ok(close(jet.tangent, [-Math.sin(angle), Math.cos(angle), 0], 1e-12));
      assert.ok(close(jet.curvature, expected, 1e-12));
    }
    for (const [lambda, mu] of [[0.5, 0], [12, -3], [3, 40]] as const) {
      const [point, first, second] = AutoMovieHumanSeam.adopt(uniform, lambda, mu);
      const copy: IAutoMovieArcLengthJet = AutoMovieHumanSeam.publish(point, first, second);
      const reading = AutoMovieHumanSeam.measureArc(uniform, copy);
      assert.deepEqual(AutoMovieHumanSeam.violations(reading, "G2", AutoMovieHumanSeam.exact(R)), []);
    }
    assert.throws(() => AutoMovieHumanSeam.adopt(uniform, -1), /speed of at least 0/u);
  });

  test("reproduces polynomials through the quintic span and the cubic column", (): void => {
    // p(x) = 2 - x + 0.5 x^2 + 0.25 x^3 - 0.1 x^4 + 0.02 x^5 on [1, 3].
    const c: number[] = [2, -1, 0.5, 0.25, -0.1, 0.02];
    const p = (x: number): number => c.reduce((s, k, i) => s + k * AutoMovieGeometryMath.pow(x, i), 0);
    const dp = (x: number): number =>
      c.reduce((s, k, i) => s + (i > 0 ? i * k * AutoMovieGeometryMath.pow(x, i - 1) : 0), 0);
    const ddp = (x: number): number =>
      c.reduce((s, k, i) => s + (i > 1 ? i * (i - 1) * k * AutoMovieGeometryMath.pow(x, i - 2) : 0), 0);
    const [a, b] = [1, 3];
    const lo: number[][] = [[p(a)], [dp(a)], [ddp(a)]];
    const hi: number[][] = [[p(b)], [dp(b)], [ddp(b)]];
    for (const u of [0, 0.15, 0.5, 0.83, 1])
      assert.ok(nclose(AutoMovieHumanSeam.quintic(lo, hi, b - a, u)[0]!, p(a + u * (b - a)), 1e-12));
    assert.ok(nclose(AutoMovieHumanSeam.quintic(lo, hi, b - a, -0.4)[0]!, p(a), 1e-12));
    assert.ok(nclose(AutoMovieHumanSeam.quintic(lo, hi, b - a, 1.6)[0]!, p(b), 1e-12));
    // q(u) = 1 + 2u - 3u^2 + 0.5u^3 per coordinate scale.
    const q = (u: number, k: number): number => k * (1 + 2 * u - 3 * u * u + 0.5 * u * u * u);
    const dq = (u: number, k: number): number => k * (2 - 6 * u + 1.5 * u * u);
    for (const u of [0, 0.3, 0.7, 1]) {
      const at: number[] = AutoMovieHumanSeam.hermite(
        [q(0, 1), q(0, 2), q(0, -1)],
        [dq(0, 1), dq(0, 2), dq(0, -1)],
        [q(1, 1), q(1, 2), q(1, -1)],
        [dq(1, 1), dq(1, 2), dq(1, -1)],
        u,
      );
      assert.ok(close(at, [q(u, 1), q(u, 2), q(u, -1)], 1e-12));
    }
  });

  test("joins a ribbon to a sphere with G2 and reads a fold and a bend", (): void => {
    const R: number = 25;
    const w: number = 0.4;
    const owner: IAutoMovieHumanSeam.ISurfaceJet = sphere(R, 1.1, w);
    const [alpha, beta] = [0.7, 0.3];
    const [qw, qww] = AutoMovieHumanSeam.ribbon(owner, alpha, beta);
    const ribbon: IAutoMovieHumanSeam.ISurfaceJet = {
      ...owner,
      across: qw,
      acrossSecond: qww,
      twist: owner.twist.map((v: number, k: number): number => alpha * v + beta * owner.alongSecond[k]!),
    };
    const joined = AutoMovieHumanSeam.measure(owner, ribbon);
    assert.deepEqual(AutoMovieHumanSeam.violations(joined, "G2", AutoMovieHumanSeam.exact(R)), []);

    const folded = AutoMovieHumanSeam.measure(owner, { ...owner, across: owner.across.map((v: number): number => -v) });
    assert.ok(nclose(folded.angle, Math.PI, 1e-9));

    // On a latitude the cross direction is square to the seam, so a normal
    // push of delta in P_ww adds delta / |P_w|^2 = delta / R^2.
    const normal: Vector = [Math.cos(w) * Math.cos(1.1), Math.cos(w) * Math.sin(1.1), Math.sin(w)];
    const delta: number = 5;
    const bent = AutoMovieHumanSeam.measure(owner, {
      ...owner,
      acrossSecond: owner.acrossSecond.map((v: number, k: number): number => v + delta * normal[k]!),
    });
    assert.ok(nclose(bent.gap, 0, 1e-12) && nclose(bent.angle, 0, 1e-12));
    assert.ok(nclose(bent.curvature, delta / (R * R), 1e-12));
    assert.throws(() => AutoMovieHumanSeam.ribbon(owner, 0, beta), /positive cross share/u);
  });

  test("keeps a seam's readings under a mirror and restores a jet mirrored twice", (): void => {
    const owner: IAutoMovieHumanSeam.ISurfaceJet = sphere(30, 0.3, 0.2);
    const neighbour: IAutoMovieHumanSeam.ISurfaceJet = {
      ...sphere(30, 0.3, 0.2),
      point: [owner.point[0]! + 0.01, owner.point[1]!, owner.point[2]! - 0.02],
      across: [owner.across[0]! + 0.5, owner.across[1]!, owner.across[2]! + 0.2],
    };
    const direct = AutoMovieHumanSeam.measure(owner, neighbour);
    const mirrored = AutoMovieHumanSeam.measure(
      AutoMovieHumanSeam.reflect(owner),
      AutoMovieHumanSeam.reflect(neighbour),
    );
    assert.ok(nclose(mirrored.gap, direct.gap, 1e-12));
    assert.ok(nclose(mirrored.angle, direct.angle, 1e-12));
    assert.ok(nclose(mirrored.curvature, direct.curvature, 1e-12));
    const twice: IAutoMovieHumanSeam.ISurfaceJet = AutoMovieHumanSeam.reflect(AutoMovieHumanSeam.reflect(owner, 0), 0);
    for (const key of ["point", "along", "alongSecond", "across", "acrossSecond", "twist"] as const)
      assert.ok(close(twice[key], owner[key], 0));
  });

  test("squares a chart direction to a curve in the skin's metric", (): void => {
    const metric: [number, number, number] = [400, 30, 9];
    const along: [number, number] = [0.8, 0.6];
    const cross: [number, number] = [-0.1, 1];
    const w: [number, number] = AutoMovieHumanSeam.square(metric, cross, along);
    const inner = (a: readonly [number, number], b: readonly [number, number]): number =>
      metric[0] * a[0] * b[0] + metric[1] * (a[0] * b[1] + a[1] * b[0]) + metric[2] * a[1] * b[1];
    assert.ok(nclose(inner(w, along), 0, 1e-9));
    // w - D1 runs along the curve, so w stays on D1's side of it.
    const shift: [number, number] = [w[0] - cross[0], w[1] - cross[1]];
    assert.ok(nclose(shift[0] * along[1] - shift[1] * along[0], 0, 1e-12));
    assert.ok((cross[0] * along[1] - cross[1] * along[0]) * (w[0] * along[1] - w[1] * along[0]) > 0);
    assert.deepEqual(AutoMovieHumanSeam.square(metric, cross, [0, 0]), cross);
  });

  test("judges each continuity order on its own readings", (): void => {
    const tolerance = { gap: 1, angle: 1, curvature: 1 };
    const reading = { gap: 0.5, angle: 2, curvature: 3 };
    assert.deepEqual(AutoMovieHumanSeam.violations(reading, "G0", tolerance), []);
    assert.equal(AutoMovieHumanSeam.violations(reading, "G1", tolerance).length, 1);
    assert.equal(AutoMovieHumanSeam.violations(reading, "G2", tolerance).length, 2);
    assert.equal(AutoMovieHumanSeam.violations({ ...reading, gap: 1 }, "G0", tolerance).length, 0);
    assert.equal(AutoMovieHumanSeam.violations({ ...reading, gap: 1.5 }, "G0", tolerance).length, 1);
  });
});
