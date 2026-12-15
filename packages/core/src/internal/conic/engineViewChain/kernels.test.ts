import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicFieldJet,
  IAutoMovieViewChain,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { IChainReading1 } from "./IChainReading1";
import { jet1 } from "./jet1";
import { jet1Into } from "./jet1Into";
import { jets } from "./jets";
import { of } from "./of";
import { point } from "./point";
import { pointInto } from "./pointInto";
import { primal } from "./primal";
import { read } from "./read";
import { ringPoints } from "./ringPoints";

const E: number = Math.SQRT2 - 1;
const constant = (value: number): IAutoMovieConicFieldJet.IJet => [
  value,
  0,
  0,
  0,
  0,
  0,
];

// Asymmetric 4-arc ellipse + varying shoulder/station derivatives so D0/D1/D2
// all exercise non-trivial station and phase coupling plus curvature joins.
function makeAsymmetricInput(): IAutoMovieViewChain.IFieldInput {
  return {
    points: [
      [[4.2, 0.8, 0, -0.3, 0, 0], [0.1, 0.05, 0, 0.02, 0, 0]],
      [[-0.2, 0.1, 0, 0.04, 0, 0], [2.7, -0.4, 0, 0.25, 0, 0]],
      [[-3.6, -0.5, 0, 0.2, 0, 0], [-0.15, 0.03, 0, -0.01, 0, 0]],
      [[0.15, -0.08, 0, 0.01, 0, 0], [-2.3, 0.35, 0, -0.15, 0, 0]],
    ],
    tangents: [
      [[0.05, 0.02, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]],
      [[-1, 0, 0, 0, 0, 0], [0.04, -0.01, 0, 0, 0, 0]],
      [[-0.03, 0.01, 0, 0, 0, 0], [-1, 0, 0, 0, 0, 0]],
      [[1, 0, 0, 0, 0, 0], [-0.06, 0.02, 0, 0, 0, 0]],
    ],
    shoulders: [
      [0.44, 0.03, 0, -0.01, 0, 0],
      [0.39, -0.02, 0, 0.015, 0, 0],
      [0.48, 0.01, 0, 0.005, 0, 0],
      [0.41, 0.025, 0, -0.02, 0, 0],
    ],
  };
}

// Analytical ellipse with semi-axes a(s) = 3 + s + 0.25 s^2, b(s) = 2 - 0.5 s + 0.1 s^2.
function makeAnalyticEllipseInput(): IAutoMovieViewChain.IFieldInput {
  return {
    points: [
      [[3, 1, 0, 0.5, 0, 0], constant(0)],
      [constant(0), [2, -0.5, 0, 0.2, 0, 0]],
      [[-3, -1, 0, -0.5, 0, 0], constant(0)],
      [constant(0), [-2, 0.5, 0, -0.2, 0, 0]],
    ],
    tangents: [
      [constant(0), constant(1)],
      [constant(-1), constant(0)],
      [constant(0), constant(-1)],
      [constant(1), constant(0)],
    ],
    shoulders: [constant(E), constant(E), constant(E), constant(E)],
  };
}

function analyticEllipseHessian(
  phi: number,
): readonly [number, number, number, number, number, number] {
  // Semi-axes a(s) = 3 + s + 0.25 s^2, b(s) = 2 - 0.5 s + 0.1 s^2 at s = 0:
  // a = 3, a' = 1, a'' = 0.5; b = 2, b' = -0.5, b'' = 0.2.
  // Q(s, phi) = cos^2(phi) / a(s)^2 + sin^2(phi) / b(s)^2 = r(s, phi)^(-2).
  const a: number = 3;
  const a1: number = 1;
  const a2: number = 0.5;
  const b: number = 2;
  const b1: number = -0.5;
  const b2: number = 0.2;
  const c: number = Math.cos(phi);
  const sn: number = Math.sin(phi);
  const c2: number = c * c;
  const s2: number = sn * sn;
  const invA: number = 1 / a;
  const invA2: number = invA * invA;
  const invA3: number = invA2 * invA;
  const invA4: number = invA2 * invA2;
  const invB: number = 1 / b;
  const invB2: number = invB * invB;
  const invB3: number = invB2 * invB;
  const invB4: number = invB2 * invB2;
  const q: number = c2 * invA2 + s2 * invB2;
  const qs: number = -2 * c2 * a1 * invA3 - 2 * s2 * b1 * invB3;
  const qss: number =
    c2 * (6 * a1 * a1 * invA4 - 2 * a2 * invA3) +
    s2 * (6 * b1 * b1 * invB4 - 2 * b2 * invB3);
  const qp: number = 2 * c * sn * (invB2 - invA2);
  const qsp: number = 4 * c * sn * (a1 * invA3 - b1 * invB3);
  const qpp: number = 2 * (c2 - s2) * (invB2 - invA2);
  const r: number = 1 / Math.sqrt(q);
  const r3: number = r * r * r;
  const r5: number = r3 * r * r;
  return [
    r,
    -0.5 * r3 * qs,
    -0.5 * r3 * qp,
    0.75 * r5 * qs * qs - 0.5 * r3 * qss,
    0.75 * r5 * qs * qp - 0.5 * r3 * qsp,
    0.75 * r5 * qp * qp - 0.5 * r3 * qpp,
  ];
}

describe("engineViewChain D0/D1/D2 kernels", (): void => {
  test("prepares first derivatives during the validated arc pass", (): void => {
    const input: IAutoMovieViewChain.IFieldInput = makeAnalyticEllipseInput();
    let reads: number = 0;
    Object.defineProperty(input.shoulders[0]!, 0, {
      get(): number { ++reads; return E; },
    });
    const prepared: ReturnType<typeof jet1Into> = jet1Into(input);
    assert.ok(prepared.success);
    const out: Float64Array = new Float64Array(5);
    for (const phase of [0, Math.PI, Math.PI / 2, 0]) {
      assert.ok(prepared.value(phase, out, 0));
      assert.ok(Math.abs(out[2]! - (phase === Math.PI / 2 ? 2 : 3)) < 1e-12);
    }
    // One premise check and one arc construction, independent of ray count.
    assert.equal(reads, 2);
  });

  test("point, pointInto, and ringPoints match read bit-for-bit across monotone, wrapped, and shuffled phases", (): void => {
    const fieldInput: IAutoMovieViewChain.IFieldInput = makeAsymmetricInput();
    const section: IAutoMovieViewChain.ISection = of(primal(fieldInput));
    assert.equal(section.fault, null);

    const n: number = 180;
    const phis: Float64Array = new Float64Array(n);
    const cosPhi: Float64Array = new Float64Array(n);
    const sinPhi: Float64Array = new Float64Array(n);
    const first: number = section.arcs[0]!.span[0];
    const twoPi: number = 2 * Math.PI;
    for (let i: number = 0; i < n; ++i) {
      const phi: number = first + (twoPi * i) / n;
      phis[i] = phi;
      cosPhi[i] = Math.cos(phi);
      sinPhi[i] = Math.sin(phi);
    }

    const outRing: Float64Array = new Float64Array(2 * n);
    assert.equal(
      ringPoints(section, phis, cosPhi.subarray(1), sinPhi, outRing),
      false,
    );
    assert.equal(
      ringPoints(section, phis, cosPhi, sinPhi.subarray(1), outRing),
      false,
    );
    assert.equal(
      ringPoints(section, phis, cosPhi, sinPhi, outRing.subarray(1)),
      false,
    );
    assert.equal(ringPoints(section, phis, cosPhi, sinPhi, outRing), true);

    const outSingle: Float64Array = new Float64Array(4);
    for (let i: number = 0; i < n; ++i) {
      const phi: number = phis[i]!;
      const r: IAutoMovieViewChain.IRead | null = read(section, phi);
      assert.ok(r !== null);
      const pt: AutoMovieVector2Tuple | null = point(section, phi);
      assert.ok(pt !== null);
      assert.equal(Object.is(pt[0], r.point[0]), true);
      assert.equal(Object.is(pt[1], r.point[1]), true);
      assert.equal(pointInto(section, phi, outSingle, 2), true);
      assert.equal(Object.is(outSingle[2], r.point[0]), true);
      assert.equal(Object.is(outSingle[3], r.point[1]), true);
      // Compare against precomputed cos/sin ray in ringPoints.
      assert.ok(Math.abs(outRing[2 * i]! - r.point[0]) < 1e-13);
      assert.ok(Math.abs(outRing[2 * i + 1]! - r.point[1]) < 1e-13);
    }

    // Non-monotone and multi-turn wrapped phases must trigger binary-search fallback cleanly.
    const shuffledPhis: Float64Array = new Float64Array([
      -5.7,
      0,
      -0,
      Math.PI,
      0.25,
      7.9,
      section.arcs[2]!.span[0],
      -0.0001,
    ]);
    const shuffledCos: Float64Array = new Float64Array(shuffledPhis.length);
    const shuffledSin: Float64Array = new Float64Array(shuffledPhis.length);
    for (let i: number = 0; i < shuffledPhis.length; ++i) {
      shuffledCos[i] = Math.cos(shuffledPhis[i]!);
      shuffledSin[i] = Math.sin(shuffledPhis[i]!);
    }
    const shuffledOut: Float64Array = new Float64Array(2 * shuffledPhis.length);
    assert.equal(
      ringPoints(section, shuffledPhis, shuffledCos, shuffledSin, shuffledOut),
      true,
    );
    for (let i: number = 0; i < shuffledPhis.length; ++i) {
      const r: IAutoMovieViewChain.IRead | null = read(
        section,
        shuffledPhis[i]!,
      );
      assert.ok(r !== null);
      assert.ok(Math.abs(shuffledOut[2 * i]! - r.point[0]) < 1e-13);
      assert.ok(Math.abs(shuffledOut[2 * i + 1]! - r.point[1]) < 1e-13);
    }

    // Faulted section returns null / false cleanly across all D0 helpers.
    const faulted: IAutoMovieViewChain.ISection = of({
      ...primal(fieldInput),
      shoulders: [1, E, E, E],
    });
    assert.ok(faulted.fault !== null);
    assert.equal(point(faulted, 0.5), null);
    assert.equal(pointInto(faulted, 0.5, outSingle, 0), false);
    assert.equal(ringPoints(faulted, phis, cosPhi, sinPhi, outRing), false);
  });

  test("near-linear A = 0 arc ray uses exact linear root branch without NaN", (): void => {
    // Symmetric circle-like chain where diagonal ray hits symmetric A ~= 0.
    const section: IAutoMovieViewChain.ISection = of({
      points: [
        [2, 0],
        [0, 2],
        [-2, 0],
        [0, -2],
      ],
      tangents: [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ],
      shoulders: [E, E, E, E],
    });
    assert.equal(section.fault, null);
    // At phi = pi/4, alpha + gamma = 0 and beta = 0 => A = 0 exact linear branch!
    const phi: number = Math.PI / 4;
    const r: IAutoMovieViewChain.IRead | null = read(section, phi);
    assert.ok(r !== null);
    assert.ok(Math.abs(Math.hypot(r.point[0], r.point[1]) - 2) < 1e-14);
    const pt: AutoMovieVector2Tuple | null = point(section, phi);
    assert.ok(pt !== null);
    assert.equal(Object.is(pt[0], r.point[0]), true);
    assert.equal(Object.is(pt[1], r.point[1]), true);
  });

  test("jet1, jet1Into, and scalar jets match analytic derivatives and agree bit-for-bit", (): void => {
    const ellipseInput: IAutoMovieViewChain.IFieldInput =
      makeAnalyticEllipseInput();
    const d2Res: ReturnType<typeof jets> = jets(ellipseInput);
    if (!d2Res.success) return assert.fail(readGeometryFailureReason(d2Res));
    const d1Res: ReturnType<typeof jet1> = jet1(ellipseInput);
    if (!d1Res.success) return assert.fail(readGeometryFailureReason(d1Res));
    const d1IntoRes: ReturnType<typeof jet1Into> = jet1Into(ellipseInput);
    if (!d1IntoRes.success)
      return assert.fail(readGeometryFailureReason(d1IntoRes));

    // Also accept 2-element IChainFieldInput1 tuples with zero conversion.
    const compactInput: IChainFieldInput1 = {
      points: ellipseInput.points.map(
        (
          p: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
        ): readonly [readonly [number, number], readonly [number, number]] => [
          [p[0][0], p[0][1]],
          [p[1][0], p[1][1]],
        ],
      ),
      tangents: ellipseInput.tangents.map(
        (
          t: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
        ): readonly [readonly [number, number], readonly [number, number]] => [
          [t[0][0], t[0][1]],
          [t[1][0], t[1][1]],
        ],
      ),
      shoulders: ellipseInput.shoulders.map(
        (s: IAutoMovieConicFieldJet.IJet): readonly [number, number] => [
          s[0],
          s[1],
        ],
      ),
    };
    const compactD1: ReturnType<typeof jet1> = jet1(compactInput);
    if (!compactD1.success)
      return assert.fail(readGeometryFailureReason(compactD1));

    const scratch: Float64Array = new Float64Array(8);
    for (const phi of [0, 0.37, Math.PI / 2, 2.15, Math.PI, 4.82]) {
      const r2: IAutoMovieViewChain.IReading | null = d2Res.value(phi);
      const r1: IChainReading1 | null = d1Res.value(phi);
      const rc: IChainReading1 | null = compactD1.value(phi);
      assert.ok(r2 !== null && r1 !== null && rc !== null);
      assert.equal(d1IntoRes.value(phi, scratch, 3), true);

      // Exact parity between D1, D1Into, compact D1, and D2 leading terms.
      assert.equal(Object.is(r1.point[0], r2.point[0]), true);
      assert.equal(Object.is(r1.point[1], r2.point[1]), true);
      assert.equal(r1.sided, r2.sided);
      for (let k: number = 0; k < 3; ++k) {
        assert.equal(Object.is(r1.radial[k], r2.radial[k]), true);
        assert.equal(Object.is(rc.radial[k], r2.radial[k]), true);
        assert.equal(Object.is(scratch[5 + k], r2.radial[k]), true);
      }
      assert.equal(Object.is(scratch[3], r2.point[0]), true);
      assert.equal(Object.is(scratch[4], r2.point[1]), true);

      // Independent closed-form analytical Hessian verification of all 6 entries.
      const expected: readonly [
        number,
        number,
        number,
        number,
        number,
        number,
      ] = analyticEllipseHessian(phi);
      assert.ok(Math.abs(r2.radial[0] - expected[0]) < 1e-13);
      assert.ok(Math.abs(r2.radial[1] - expected[1]) < 1e-12);
      assert.ok(Math.abs(r2.radial[2] - expected[2]) < 1e-12);
      assert.ok(Math.abs(r2.radial[3] - expected[3]) < 1e-11);
      assert.ok(Math.abs(r2.radial[4] - expected[4]) < 1e-11);
      assert.ok(Math.abs(r2.radial[5] - expected[5]) < 1e-11);
    }
  });

  test("preserves sided join flags and returns fault for invalid D1/D2 chains", (): void => {
    const asym: IAutoMovieViewChain.IFieldInput = makeAsymmetricInput();
    const section: IAutoMovieViewChain.ISection = of(primal(asym));
    assert.equal(section.fault, null);
    const d1: ReturnType<typeof jet1> = jet1(asym);
    const d2: ReturnType<typeof jets> = jets(asym);
    if (!d1.success) return assert.fail(readGeometryFailureReason(d1));
    if (!d2.success) return assert.fail(readGeometryFailureReason(d2));

    let sawSided: boolean = false;
    for (let j: number = 0; j < section.arcs.length; ++j) {
      const joinPhase: number = section.arcs[j]!.span[0];
      const r1: IChainReading1 | null = d1.value(joinPhase);
      const r2: IAutoMovieViewChain.IReading | null = d2.value(joinPhase);
      assert.ok(r1 !== null && r2 !== null);
      assert.equal(r1.sided, r2.sided);
      if (r1.sided) sawSided = true;
      for (let k: number = 0; k < 3; ++k)
        assert.equal(Object.is(r1.radial[k], r2.radial[k]), true);
    }
    assert.equal(sawSided, true);

    const badD1: ReturnType<typeof jet1> = jet1({
      ...asym,
      shoulders: [constant(1), ...asym.shoulders.slice(1)],
    });
    assert.equal(badD1.success, false);
    const badD1Into: ReturnType<typeof jet1Into> = jet1Into({
      ...asym,
      shoulders: [constant(0), ...asym.shoulders.slice(1)],
    });
    assert.equal(badD1Into.success, false);
  });

  test("caches compiled sections across repeated calls, isolates unrelated sections, and recompiles changed sections once", (): void => {
    const rawA: IAutoMovieViewChain.ISection = of(primal(makeAsymmetricInput()));
    const rawB: IAutoMovieViewChain.ISection = of(
      primal(makeAnalyticEllipseInput()),
    );
    const rawA2: IAutoMovieViewChain.ISection = of(
      primal(makeAsymmetricInput()),
    );
    assert.equal(rawA.fault, null);
    assert.equal(rawB.fault, null);
    assert.equal(rawA2.fault, null);

    // Construct fresh section wrappers not yet in COMPILED_CHAIN_SECTIONS so
    // getter counters observe exact compileChainSection invocations.
    const wrapSection = (
      src: IAutoMovieViewChain.ISection,
    ): {
      readonly section: IAutoMovieViewChain.ISection;
      readonly getReads: () => number;
    } => {
      let reads: number = 0;
      const section: IAutoMovieViewChain.ISection = {
        input: src.input,
        fault: src.fault,
        joins: src.joins,
        get arcs(): IAutoMovieViewChain.IArc[] {
          reads += 1;
          return src.arcs;
        },
      };
      return {
        section,
        getReads: (): number => reads,
      };
    };

    const a = wrapSection(rawA);
    const b = wrapSection(rawB);
    const a2 = wrapSection(rawA2);

    const out: Float64Array = new Float64Array(2);
    const phis: Float64Array = Float64Array.of(0.1, 1.2, 2.5, 4.1);
    const cosPhi: Float64Array = Float64Array.from(phis, Math.cos);
    const sinPhi: Float64Array = Float64Array.from(phis, Math.sin);
    const outRing: Float64Array = new Float64Array(2 * phis.length);

    // 25 repeated queries across point, pointInto, read, and ringPoints compile A exactly once.
    for (let i: number = 0; i < 25; ++i) {
      const phi: number = (i * 0.23) % (2 * Math.PI);
      assert.ok(point(a.section, phi) !== null);
      assert.equal(pointInto(a.section, phi, out, 0), true);
      assert.ok(read(a.section, phi) !== null);
    }
    assert.equal(ringPoints(a.section, phis, cosPhi, sinPhi, outRing), true);
    assert.equal(a.getReads(), 1);

    // Unrelated section B compiles once without evicting A.
    assert.ok(point(b.section, 0.5) !== null);
    assert.ok(point(b.section, 1.7) !== null);
    assert.equal(b.getReads(), 1);
    assert.ok(point(a.section, 0.9) !== null);
    assert.equal(a.getReads(), 1);

    // A distinct changed section compiles once independently.
    assert.ok(point(a2.section, 0.9) !== null);
    assert.equal(a2.getReads(), 1);
    assert.equal(a.getReads(), 1);
  });

  test("ringPoints scales linearly O(P) with zero trig calls and exact single-pass array reads", (): void => {
    const section: IAutoMovieViewChain.ISection = of(
      primal(makeAsymmetricInput()),
    );
    assert.equal(section.fault, null);
    const first: number = section.arcs[0]!.span[0];
    const twoPi: number = 2 * Math.PI;

    for (const pCount of [32, 128, 256] as const) {
      const rawPhis: Float64Array = new Float64Array(pCount);
      const rawCos: Float64Array = new Float64Array(pCount);
      const rawSin: Float64Array = new Float64Array(pCount);
      for (let i: number = 0; i < pCount; ++i) {
        const phi: number = first + (twoPi * i) / pCount;
        rawPhis[i] = phi;
        rawCos[i] = Math.cos(phi);
        rawSin[i] = Math.sin(phi);
      }

      let phiReads: number = 0;
      let cosReads: number = 0;
      let sinReads: number = 0;
      const counted = (
        arr: Float64Array,
        onRead: () => void,
      ): ArrayLike<number> =>
        new Proxy(arr, {
          get(target: Float64Array, prop: string | symbol): unknown {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) onRead();
            return Reflect.get(target, prop);
          },
        });

      const outUV: Float64Array = new Float64Array(2 * pCount);
      assert.equal(
        ringPoints(
          section,
          counted(rawPhis, (): void => {
            phiReads += 1;
          }),
          counted(rawCos, (): void => {
            cosReads += 1;
          }),
          counted(rawSin, (): void => {
            sinReads += 1;
          }),
          outUV,
        ),
        true,
      );
      // Exact 1:1 linear O(P) single-pass consumption of caller-precomputed rays.
      assert.equal(phiReads, pCount);
      assert.equal(cosReads, pCount);
      assert.equal(sinReads, pCount);
    }
  });

  test("jet1 and jet1Into skip higher-order jet slots [2..5] and read inputs zero times during phase queries", (): void => {
    const base: IAutoMovieViewChain.IFieldInput = makeAnalyticEllipseInput();
    let lowReads: number = 0;
    let highReads: number = 0;
    const trackJet = (
      jet: IAutoMovieConicFieldJet.IJet,
    ): IAutoMovieConicFieldJet.IJet =>
      new Proxy(jet, {
        get(
          target: IAutoMovieConicFieldJet.IJet,
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) {
            const idx: number = Number(prop);
            if (idx <= 1) lowReads += 1;
            else highReads += 1;
          }
          return Reflect.get(target, prop);
        },
      });

    const trackedInput: IAutoMovieViewChain.IFieldInput = {
      points: base.points.map(
        (
          p: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
        ): [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] => [
          trackJet(p[0]),
          trackJet(p[1]),
        ],
      ),
      tangents: base.tangents.map(
        (
          t: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
        ): [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] => [
          trackJet(t[0]),
          trackJet(t[1]),
        ],
      ),
      shoulders: base.shoulders.map(trackJet),
    };

    const preparedD1: ReturnType<typeof jet1> = jet1(trackedInput);
    if (!preparedD1.success)
      return assert.fail(readGeometryFailureReason(preparedD1));
    assert.ok(lowReads > 0);
    // D1 preparation must never touch phase or second-order jet components [2..5].
    assert.equal(highReads, 0);

    const readsAfterPrepare: number = lowReads;
    // Repeated, reversed, and shuffled phase reads on the returned sampler
    // must never re-run preparation or re-read input jets.
    const queryPhases: readonly number[] = [
      ...Array.from(
        { length: 32 },
        (_: unknown, i: number): number => (2 * Math.PI * i) / 32,
      ),
      ...Array.from(
        { length: 32 },
        (_: unknown, i: number): number => (2 * Math.PI * (31 - i)) / 32,
      ),
      4.91,
      0.13,
      3.14,
      0.13,
      5.77,
    ];
    for (const phi of queryPhases) {
      assert.ok(preparedD1.value(phi) !== null);
    }
    assert.equal(lowReads, readsAfterPrepare);
    assert.equal(highReads, 0);

    const preparedD1Into: ReturnType<typeof jet1Into> = jet1Into(trackedInput);
    if (!preparedD1Into.success)
      return assert.fail(readGeometryFailureReason(preparedD1Into));
    assert.equal(highReads, 0);
    const readsAfterIntoPrepare: number = lowReads;
    const scratch: Float64Array = new Float64Array(5);
    for (const phi of queryPhases) {
      assert.equal(preparedD1Into.value(phi, scratch, 0), true);
    }
    assert.equal(lowReads, readsAfterIntoPrepare);
    assert.equal(highReads, 0);

    // D2 jets reads higher-order jet slots during prepare only, then samples
    // repeated/reversed/shuffled phases from compiled SoA buffers with 0 input reads.
    const preparedD2: ReturnType<typeof jets> = jets(trackedInput);
    if (!preparedD2.success)
      return assert.fail(readGeometryFailureReason(preparedD2));
    assert.ok(highReads > 0);
    const lowAfterD2Prepare: number = lowReads;
    const highAfterD2Prepare: number = highReads;
    for (const phi of queryPhases) {
      assert.ok(preparedD2.value(phi) !== null);
    }
    assert.equal(lowReads, lowAfterD2Prepare);
    assert.equal(highReads, highAfterD2Prepare);
  });

  test("compileChainField matches of fault diagnostics and monotone cursors agree across ascending, descending, and wrapped queries", (): void => {
    const base: IAutoMovieViewChain.IFieldInput = makeAsymmetricInput();
    const cases: readonly IAutoMovieViewChain.IFieldInput[] = [
      { ...base, points: base.points.slice(0, 2) },
      { ...base, points: [[constant(0), constant(0)], ...base.points.slice(1)] },
      {
        ...base,
        tangents: [[constant(0), constant(0)], ...base.tangents.slice(1)],
      },
      { ...base, shoulders: [constant(1), ...base.shoulders.slice(1)] },
      {
        ...base,
        points: [base.points[0]!, base.points[3]!, base.points[2]!, base.points[1]!],
      },
      {
        ...base,
        tangents: [
          [constant(0), constant(1)],
          [constant(0), constant(1)],
          ...base.tangents.slice(2),
        ],
      },
      {
        ...base,
        tangents: [
          [constant(0), constant(-1)],
          ...base.tangents.slice(1),
        ],
      },
    ];
    for (const bad of cases) {
      const refFault: string | null = of(primal(bad)).fault;
      assert.ok(refFault !== null);
      const r1: ReturnType<typeof jet1> = jet1(bad);
      const r2: ReturnType<typeof jets> = jets(bad);
      assert.equal(r1.success, false);
      assert.equal(r2.success, false);
      if (!r1.success) assert.equal(readGeometryFailureReason(r1), refFault);
      if (!r2.success) assert.equal(readGeometryFailureReason(r2), refFault);
    }

    // Compare ascending, descending, wrapped, and join queries on asymmetric chain.
    const d1Asc: ReturnType<typeof jet1> = jet1(base);
    const d1Desc: ReturnType<typeof jet1> = jet1(base);
    const d1Into: ReturnType<typeof jet1Into> = jet1Into(base);
    const d2Asc: ReturnType<typeof jets> = jets(base);
    const d2Desc: ReturnType<typeof jets> = jets(base);
    if (
      !d1Asc.success ||
      !d1Desc.success ||
      !d1Into.success ||
      !d2Asc.success ||
      !d2Desc.success
    ) {
      return assert.fail("expected asymmetric chain to prepare cleanly");
    }
    const phases: readonly number[] = [
      -6.1, 0, 0.31, 1.45, 2.7, 3.14, 4.9, 6.2, 8.15,
    ];
    const scratch: Float64Array = new Float64Array(5);
    const ascR2: IAutoMovieViewChain.IReading[] = phases.map(
      (phi: number): IAutoMovieViewChain.IReading => d2Asc.value(phi)!,
    );
    const ascR1: IChainReading1[] = phases.map(
      (phi: number): IChainReading1 => d1Asc.value(phi)!,
    );
    for (let i: number = phases.length - 1; i >= 0; --i) {
      const phi: number = phases[i]!;
      const rev2: IAutoMovieViewChain.IReading | null = d2Desc.value(phi);
      const rev1: IChainReading1 | null = d1Desc.value(phi);
      assert.ok(rev2 !== null && rev1 !== null);
      assert.equal(d1Into.value(phi, scratch, 0), true);
      assert.deepEqual(rev2, ascR2[i]);
      assert.deepEqual(rev1, ascR1[i]);
      assert.equal(Object.is(scratch[0], rev2.point[0]), true);
      assert.equal(Object.is(scratch[1], rev2.point[1]), true);
      for (let k: number = 0; k < 3; ++k) {
        assert.equal(Object.is(rev1.radial[k], rev2.radial[k]), true);
        assert.equal(Object.is(scratch[2 + k], rev2.radial[k]), true);
      }
    }

    // Non-station-only jet input (non-zero [2]/[4]/[5] phase coupling) must route
    // through the full 6-component AD fallback cleanly without throwing or NaN.
    const source: [number, number, number, number, number, number] = [
      4.2, 0.8, 0.05, -0.3, 0.01, -0.02,
    ];
    let reads: number = 0;
    const coupled: IAutoMovieViewChain.IFieldInput = {
      ...base,
      points: [
        [
          new Proxy(source, {
            get(target, key) {
              ++reads;
              return Reflect.get(target, key);
            },
          }),
          [0.1, 0.05, 0, 0.02, 0, 0],
        ],
        ...base.points.slice(1),
      ],
    };
    const d2Coupled: ReturnType<typeof jets> = jets(coupled);
    if (!d2Coupled.success)
      return assert.fail(readGeometryFailureReason(d2Coupled));
    reads = 0;
    for (const phi of [0.25, 1.8, 4.1]) {
      const reading: IAutoMovieViewChain.IReading | null =
        d2Coupled.value(phi);
      assert.ok(reading !== null);
      for (let k: number = 0; k < 6; ++k) {
        assert.equal(Number.isFinite(reading.radial[k]), true);
      }
    }
    // Coupled phase derivative on arc 0 changes dR/dphi at phi = 0.25 relative to uncoupled.
    const uncoupledAt025: IAutoMovieViewChain.IReading | null =
      d2Asc.value(0.25);
    const coupledAt025: IAutoMovieViewChain.IReading | null =
      d2Coupled.value(0.25);
    assert.ok(uncoupledAt025 !== null && coupledAt025 !== null);
    assert.equal(
      Object.is(coupledAt025.radial[0], uncoupledAt025.radial[0]),
      true,
    );
    assert.ok(
      Math.abs(coupledAt025.radial[2] - uncoupledAt025.radial[2]) > 1e-4,
    );
    source[1] += 2;
    const reread: IAutoMovieViewChain.IReading | null = d2Coupled.value(0.25);
    assert.ok(reread !== null);
    assert.equal(reads, 0);
    for (let i: number = 0; i < 6; ++i)
      assert.ok(Object.is(reread.radial[i], coupledAt025.radial[i]));
    const edited = jets(coupled);
    if (!edited.success) return assert.fail(readGeometryFailureReason(edited));
    const changed: IAutoMovieViewChain.IReading | null = edited.value(0.25);
    assert.ok(changed !== null);
    assert.ok(Math.abs(changed.radial[1] - reread.radial[1]) > 1e-4);
  });
});
