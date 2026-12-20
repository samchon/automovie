import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftChain } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanConicLoft,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanNativeGirthClosure } from "../../../generation/body/measurement/AutoMovieHumanNativeGirthClosure";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { AutoMovieHumanNativeFamily } from "../../../generation/body/surface/AutoMovieHumanNativeFamily";
import { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";

type Pair = AutoMovieVector2Tuple;
type Point = AutoMovieVector3Tuple;

test("a tilted ellipse recovers its supports and perimeter on both native charts", (): void => {
  for (const reflected of [false, true]) {
    const family: IAutoMovieHumanConicLoft.IFamily = makeMeasuredEllipseFamily(reflected);
    const sign: number = reflected ? -1 : 1;
    for (const [i, station] of family.knots.entries()) {
      const fields: number[] = family.values.map((row: number[]): number => row[i]!);
      const [a, b]: Pair = stretch(station).value;
      const target: number = ellipsePerimeter(a, b);
      const initial: number[] = AutoMovieHumanNativeGirthClosure.shift(fields, family.layout, -0.3);
      const closed: AutoMovieHumanNativeGirthClosure.IClosed =
        AutoMovieHumanNativeGirthClosure.solve(initial, family.layout, target);
      assert.ok(nclose(closed.tape, target, 1e-10));
      assert.ok(nclose(closed.fullness, 0.3, 1e-11));
      // Maximise each sinusoidal coordinate independently. Reflection
      // exchanges the two y contacts while retaining the x contacts.
      const dx: number = Math.hypot(14.4, 5.4);
      const dy: number = Math.hypot(10.8, 7.2);
      assert.ok(nclose(closed.values[0]!, a * (3 + dx), 1e-12));
      assert.ok(nclose(closed.values[4]!, a * (3 - dx), 1e-12));
      assert.ok(nclose(closed.values[3]!, b * (-2 * sign + dy), 1e-12));
      assert.ok(nclose(closed.values[7]!, b * (-2 * sign - dy), 1e-12));
    }
  }
});

test("native chart partials transport an eccentric ellipse through a varying directional scale", (): void => {
  // Extremal angles are independent of the two positive axis stretches.
  const u: number = Math.atan2(-5.4, 14.4);
  const v: number = Math.atan2(7.2, 10.8);
  const angles: number[] = [u, v, u + Math.PI, v + Math.PI, 0.2, 1.3, 2.8, 4.5, 5.9];
  for (const reflected of [false, true]) {
    const family: IAutoMovieHumanConicLoft.IFamily = makeMeasuredEllipseFamily(reflected);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(family, family.knots);
    assert.ok(loft.chain !== null && loft.surface !== null);
    assert.deepEqual(loft.surface.domain, [0, 60]);
    for (const station of [0, 15, 20, 45, 60]) {
      const samples: ISample[] = angles.map(
        (theta: number): ISample => ellipseSample(station, theta, reflected ? -1 : 1),
      );
      const ring: IAutoMovieResult<Point[], IAutoMovieGeometryError, null> =
        AutoMovieGeometryLoftChain.ring(loft.chain, station, samples.map((sample: ISample): number => sample.phase));
      assert.ok(ring.success);
      for (const [index, sample] of samples.entries()) {
        const read: IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> =
          loft.surface.jet(station, sample.phase);
        assert.ok(read.success);
        checkJet(sample, read.value, ring.value[index]!);
        if (loft.surface.point !== undefined) {
          const point: IAutoMovieResult<Point, IAutoMovieGeometryError, null> =
            loft.surface.point(station, sample.phase);
          assert.ok(point.success);
          for (const k of [0, 1, 2] as const)
            assert.ok(nclose(point.value[k], sample.world.p[k], 1e-10));
        }
      }
    }
  }
});

/** Perimeter via the binomial series in squared semiaxis contrast. */
function ellipsePerimeter(a: number, b: number): number {
  // Trace and determinant of the affine ellipse give (major ± minor)².
  const trace: number = a * a * (14.4 ** 2 + 5.4 ** 2) + b * b * (10.8 ** 2 + 7.2 ** 2);
  const twiceAreaFactor: number = 2 * 18 * 9 * a * b;
  const h: number = (trace - twiceAreaFactor) / (trace + twiceAreaFactor);
  let sum: number = 1;
  let term: number = 1;
  for (let i: number = 1; i <= 32; ++i) {
    term *= h * ((1.5 - i) / i) ** 2;
    sum += term;
  }
  return Math.PI * Math.sqrt(trace + twiceAreaFactor) * sum;
}

interface IStretch {
  value: Pair;
  first: Pair;
  second: Pair;
}

/** Unique quintic with both endpoint derivatives and curvatures zero. */
function stretch(station: number): IStretch {
  const t: number = station / 60;
  const f: number = t * t * t * (10 - 15 * t + 6 * t * t);
  const d: number = t * t * (1 - t) * (1 - t) / 2;
  const dd: number = t * (1 - t) * (1 - 2 * t) / 60;
  return {
    value: [1 + f / 4, 1 - f / 8],
    first: [d / 4, -d / 8],
    second: [dd / 4, -dd / 8],
  };
}

interface ISample {
  phase: number;
  s: number;
  t: number;
  ss: number;
  st: number;
  tt: number;
  world: IAutoMovieSolidSurface.IJet;
}

/** Differentiate the affine image of a circle in eccentric angle theta.
 * The loft uses polar phase, so differentiate atan2 for the pullback.
 */
function ellipseSample(station: number, theta: number, sign: number): ISample {
  const c: number = Math.cos(theta);
  const d: number = Math.sin(theta);
  const x: number = 14.4 * c - 5.4 * d;
  const y: number = 10.8 * c + 7.2 * d;
  const tx: number = -14.4 * d - 5.4 * c;
  const ty: number = -10.8 * d + 7.2 * c;
  const { value: a, first: b, second: e }: IStretch = stretch(station);
  const p: Pair = [a[0] * (3 + x), a[1] * (-2 + y)];
  const s: Pair = [b[0] * (3 + x), b[1] * (-2 + y)];
  const t: Pair = [a[0] * tx, a[1] * ty];
  const ss: Pair = [e[0] * (3 + x), e[1] * (-2 + y)];
  const st: Pair = [b[0] * tx, b[1] * ty];
  const tt: Pair = [-a[0] * x, -a[1] * y];
  const square: number = p[0] * p[0] + p[1] * p[1];
  function phase(q: Pair): number {
    return sign * (p[0] * q[1] - p[1] * q[0]) / square;
  }
  function second(i: Pair, j: Pair, ij: Pair): number {
    return phase(ij) + (sign * (j[0] * i[1] - j[1] * i[0]) -
      2 * (p[0] * j[0] + p[1] * j[1]) * phase(i)) / square;
  }
  function vector(q: Pair): Point {
    return [q[0], -0.6 * q[1], sign * 0.8 * q[1]];
  }
  return {
    phase: sign * Math.atan2(p[1], p[0]),
    s: phase(s), t: phase(t),
    ss: second(s, s, ss), st: second(s, t, st), tt: second(t, t, tt),
    world: {
      p: [2 + p[0], 10 + 0.8 * station - 0.6 * p[1], sign * (6 + 0.6 * station + 0.8 * p[1])],
      u: [s[0], 0.8 - 0.6 * s[1], sign * (0.6 + 0.8 * s[1])],
      v: vector(t), uu: vector(ss), uv: vector(st), vv: vector(tt),
    },
  };
}

/** Compose the native jet with (station, phase(station, theta)). */
function checkJet(q: ISample, jet: IAutoMovieSolidSurface.IJet, ring: Point): void {
  for (const k of [0, 1, 2] as const) {
    const v: number = jet.v[k];
    const uv: number = jet.uv[k];
    const vv: number = jet.vv[k];
    assert.ok(nclose(ring[k], q.world.p[k], 1e-10));
    assert.ok(nclose(jet.p[k], q.world.p[k], 1e-10));
    assert.ok(nclose(jet.u[k] + v * q.s, q.world.u[k], 1e-11));
    assert.ok(nclose(v * q.t, q.world.v[k], 1e-10));
    assert.ok(nclose(jet.uu[k] + 2 * uv * q.s + vv * q.s * q.s + v * q.ss, q.world.uu[k], 1e-12));
    assert.ok(nclose(uv * q.t + vv * q.s * q.t + v * q.st, q.world.uv[k], 1e-11));
    assert.ok(nclose(vv * q.t * q.t + v * q.tt, q.world.vv[k], 1e-10));
  }
}

/**
 * A tilted 18 by 9 mm ellipse on a 60 mm sloping axis, with centre (3,-2)
 * in its local chart. The native tissue law stretches the chart by (5/4,7/8)
 * over the full axis, including between the four material knots.
 *
 * @param reflected Reflect world z and reverse chart phase.
 */
function makeMeasuredEllipseFamily(
  reflected: boolean = false,
): IAutoMovieHumanConicLoft.IFamily {
  // S = R diag(18²,9²) Rᵀ with the major axis along (4/5,3/5).
  // The support point for n is centre + S n / sqrt(nᵀ S n).
  const xx: number = (18 * 18 * 16 + 9 * 9 * 9) / 25;
  const yy: number = (18 * 18 * 9 + 9 * 9 * 16) / 25;
  const xy: number = ((18 * 18 - 9 * 9) * 12) / 25;
  const x: number = Math.sqrt(xx);
  const y: number = Math.sqrt(yy);
  // Undo the affine map to the unit circle. The adjacent radius vectors
  // have dot product ±Sxy/√(Sxx Syy), giving the half-angle conic weight.
  function shoulder(sign: number): number {
    const weight: number = Math.sqrt((1 + sign * xy / (x * y)) / 2);
    return weight / (1 + weight);
  }
  const fields: number[] = [
    3 + x, -2 + xy / x,
    3 + xy / y, -2 + y,
    3 - x, -2 - xy / x,
    3 - xy / y, -2 - y,
    shoulder(1), shoulder(-1), shoulder(1), shoulder(-1),
  ];
  const knots: number[] = [0, 20, 40, 60];
  const original: IAutoMovieHumanConicLoft.IFamily = {
    name: "measured.ellipse",
    centres: [[2, 10, 6], [2, 58, 42]],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: fields.map((value: number): number[] => knots.map((): number => value)),
  };
  const twin: IAutoMovieHumanConicLoft.IFamily =
    AutoMovieHumanConicLoft.mirror(original, "measured.ellipse.mirror");
  const originals: Map<string, IAutoMovieViewPart> = new Map([
    [original.name, AutoMovieHumanConicLoft.source(original, knots)],
    [twin.name, AutoMovieHumanConicLoft.source(twin, knots)],
  ]);
  const native: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanNativeFamily.create({
    original,
    bone: original,
    originals,
    axis: AutoMovieHumanConicLoft.axis(original),
    scale: AutoMovieHumanNativeScaleProfile.create([[0, [1, 1]], [60, [1.25, 0.875]]]),
    station: (station: number): number => station,
    features: [],
    protection: [],
  });
  return reflected ? AutoMovieHumanConicLoft.mirror(native, twin.name) : native;
}
