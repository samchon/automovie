import { AutoMovieGeometryConicArc } from "./AutoMovieGeometryConicArc";
import { AutoMovieGeometryConicFieldJet } from "./AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometryConicHermite } from "./AutoMovieGeometryConicHermite";
import { AutoMovieGeometryConicHermiteField } from "./AutoMovieGeometryConicHermiteField";
import { readGeometryFailureReason } from "../../internal/geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResult, IAutoMovieGeometryError } from "@automovie/interface";

import {
  ConstructionConicOracle,
} from "../../internal/test/engine/construction/ConstructionConicOracle";
import type { IAutoMovieConicHermiteField } from "./IAutoMovieConicHermiteField";
import type { IAutoMovieConicArc } from "./IAutoMovieConicArc";
import type { IAutoMovieConicFieldJet } from "./IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "./IAutoMovieConicHermite";
import type { IAutoMoviePolarSector } from "./IAutoMoviePolarSector";

describe("AutoMovieGeometryConicHermiteField.projective", (): void => {
  /**
   * A positive rational clock cannot change the geometric curve or its polar jet.
   *
   * Fixture: a degree-elevated exact ellipse quarter of half extents a and b, as
   * a rational cubic with end weights 1 and k^3, inner weights u k and u k^2,
   * where w = sqrt(1/2), u = (1 + 2 w) / 3 and q = 2 w / (1 + 2 w); weight i
   * scaled by k^i is exactly the reparametrization t = k v / (1 - v + k v), so
   * the curve does not move.
   *
   * Scenarios:
   *
   * 1. For aspects 1 to 64, both orientations, scales 0.001, 1 and 1000, and k from
   *    1e-100 to 1e100, the radius and its two angular derivatives at the ends,
   *    near both ends and at 33 interior shares equal the independent implicit
   *    ellipse's within 2e-9 (the oracle's comparison); a made 0.01 slope error
   *    is rejected by the same comparison.
   * 2. G2 preparations (`AutoMovieGeometryConicHermite.create(1, 1, sqrt 2 - 1, tau)`)
   *    with tau from 1e-12 to 1e-240 give a circle: the radius within 1e-7 of 1,
   *    and the polar curvature numerator nonnegative to 256 epsilon of its size,
   *    at seven shares of the arc.
   * 3. The projective readings (`AutoMovieGeometryConicHermiteField.projective`) of a
   *    patch at clocks -700, 0 and 700 in the plain and the source-Hessian
   *    algebras: the clocked logarithms equal log w_i + i clock (plus log 3 on
   *    the two inner controls) minus the logarithm of the sum of their
   *    exponentials, computed independently with the largest subtracted, within
   *    1e-9 of their size; at most four primal reads are spent; two queries share
   *    no result array.
   * 4. Raw rays (`AutoMovieGeometryConicArc.locate`) at aspects and scales 0.001, 1
   *    and 1000, shoulders 1e-12 to 1 - epsilon and six phases are found with a
   *    native parameter; at shoulder sqrt 2 - 1 (the exact ellipse) the point,
   *    the unit tangent and the radial jet equal the implicit ellipse's within
   *    2e-9 of the larger of the scale and the value; two queries share no result
   *    array.
   */
  test("a positive rational clock cannot change the geometric curve or its polar jet", (): void => {
    const w: number = Math.SQRT1_2;
    const u: number = (1 + 2 * w) / 3;
    const q: number = (2 * w) / (1 + 2 * w);
    const shares: number[] = [
      0,
      1e-12,
      1 - 1e-12,
      1,
      ...Array.from(
        { length: 33 },
        (_: unknown, i: number): number => (i + 0.3) / 34,
      ),
    ];
    const aspects: number[] = [1, 2, 4, 8, 16, 32, 64];
    const orientations: boolean[] = [false, true];
    const scales: number[] = [0.001, 1, 1000];
    const clocks: number[] = [1e-100, 1e-30, 1e-10, 1, 1e10, 1e30, 1e100];

    // 1. A circle has no second orientation. The clock is no part of the ellipse, so one reference serves all clocks.
    const findings: string[] = [];
    const patches: [number, IAutoMovieConicHermite.IPatch][] = [];
    for (const aspect of aspects)
      for (const reverse of aspect === 1 ? [false] : orientations)
        for (const scale of scales) {
          const a: number = scale * (reverse ? aspect : 1);
          const b: number = scale * (reverse ? 1 : aspect);
          const references: IAutoMoviePolarSector.Jet[] = shares.map(
            (share: number): IAutoMoviePolarSector.Jet =>
              ConstructionConicOracle.ellipse(a, b, (share * Math.PI) / 2),
          );
          for (const k of clocks) {
            const patch: IAutoMovieConicHermite.IPatch = {
              extent: a,
              deficit: a,
              height: b,
              native: 1,
              angle: Math.PI / 2,
              curvature: a / (b * b),
              points: [
                [0, 0],
                [0, q],
                [1 - q, 1],
                [1, 1],
              ],
              weights: [1, u * k, u * k * k, k ** 3],
            };
            if (patches.length < 6) patches.push([k, patch]);
            for (const [i, share] of shares.entries())
              ConstructionConicOracle.compare(
                findings,
                `ellipse ${aspect}/${reverse}/${scale}/${k}/${share}`,
                AutoMovieGeometryConicHermite.radius(patch, share * patch.angle),
                references[i]!,
                scale,
                2e-9,
              );
          }
        }
    assert.deepEqual(findings, [], "ellipse findings");
    const red: string[] = [];
    const expected: IAutoMoviePolarSector.Jet = ConstructionConicOracle.ellipse(
      3,
      2,
      0.3,
    );
    ConstructionConicOracle.compare(
      red,
      "made slope",
      [expected[0], expected[1] + 0.01, expected[2]],
      expected,
      1,
      2e-9,
    );
    assert.ok(red.length !== 0, "a made 0.01 slope error is rejected");
    // The ellipse of half extents 3 and 2 by hand: 3 and 2 at its vertices, where it
    // is level, with r'' = r (1 - r² / s²) for the other half extent s, and
    // 6 sqrt(2 / 13) half way. A turned ellipse is not taken for it.
    for (const [a, b] of [[3, 2], [2, 3], [2, 2]] as const) {
      const vertices: string[] = [];
      for (const [angle, r, s] of [[0, a, b], [Math.PI / 2, b, a]] as const)
        ConstructionConicOracle.compare(
          vertices, `vertex ${a}/${b}/${angle}`,
          ConstructionConicOracle.ellipse(a, b, angle), [r, 0, r * (1 - (r * r) / (s * s))], 1, 1e-12,
        );
      assert.deepEqual(vertices, []);
    }
    const half: number = ConstructionConicOracle.ellipse(3, 2, Math.PI / 4)[0];
    assert.ok(Math.abs(half - 6 * Math.sqrt(2 / 13)) < 1e-12);
    const turned: string[] = [];
    ConstructionConicOracle.compare(
      turned, "turned", ConstructionConicOracle.ellipse(2, 3, 0.3), expected, 1, 2e-9,
    );
    assert.ok(turned.length !== 0, "the ellipse of exchanged half extents is rejected");

    // 2.
    const E: number = Math.SQRT2 - 1;
    for (const tau of [1e-12, 1e-30, 1e-60, 1e-120, 1e-240]) {
      const result: IAutoMovieResult<IAutoMovieConicHermite.IPatch | null, IAutoMovieGeometryError, null> =
        AutoMovieGeometryConicHermite.create(1, 1, E, tau);
      if (!result.success) throw new Error(`G2 fixture ${tau}: ${readGeometryFailureReason(result)}`);
      const prepared: IAutoMovieConicHermite.IPatch | null = result.value;
      if (prepared === null)
        throw new Error(`G2 fixture ${tau}: no replacement patch`);
      for (const share of [0, 0.01, 0.1, 0.5, 0.9, 0.99, 1]) {
        const jet: IAutoMoviePolarSector.Jet = AutoMovieGeometryConicHermite.radius(
          prepared,
          share * prepared.angle,
        );
        const turn: number = jet[0] ** 2 + 2 * jet[1] ** 2 - jet[0] * jet[2];
        const floor: number =
          256 *
          Number.EPSILON *
          (jet[0] ** 2 + 2 * jet[1] ** 2 + Math.abs(jet[0] * jet[2]));
        assert.ok(Math.abs(jet[0] - 1) <= 1e-7, `G2 ${tau}/${share} radius`);
        assert.ok(turn >= -floor, `G2 ${tau}/${share} curvature`);
      }
    }

    // 3.
    function independentLogs(
      patch: IAutoMovieConicHermite.IPatch,
      clock: number,
    ): number[] {
      const raw: number[] = patch.weights.map(
        (weight: number, i: number): number =>
          Math.log(weight) + (i === 1 || i === 2 ? Math.log(3) : 0) + i * clock,
      );
      const top: number = Math.max(...raw);
      const normalizer: number =
        top +
        Math.log(
          raw.reduce(
            (sum: number, value: number): number => sum + Math.exp(value - top),
            0,
          ),
        );
      return raw.map((value: number): number => value - normalizer);
    }
    function projective<T>(
      ops: IAutoMovieConicFieldJet.IAlgebra<T>,
      patch: IAutoMovieConicHermite.IPatch<T>,
      first: IAutoMovieConicHermite.IPatch,
      clock: number,
      leading: (value: T) => number,
      label: string,
    ): void {
      let reads: number = 0;
      const counted: IAutoMovieConicFieldJet.IAlgebra<T> = {
        ...ops,
        value: (value: T): number => {
          reads++;
          return ops.value(value);
        },
      };
      const weights: T[] = patch.weights.map((value: T): T => ops.log(value));
      const actual: IAutoMovieConicHermiteField.IProjective<T> =
        AutoMovieGeometryConicHermiteField.projective(
          counted,
          patch,
          weights,
          clock,
        );
      assert.ok(reads <= 4, `${label} primal reads`);
      const logs: number[] = independentLogs(first, clock);
      logs.forEach((expectedLog: number, i: number): void => {
        assert.ok(Math.abs(leading(actual.logs[i]!) - expectedLog) <=
            1e-9 * Math.max(1, Math.abs(expectedLog)), `${label} log ${i} at ${clock}`);
      });
      const next: IAutoMovieConicHermiteField.IProjective<T> =
        AutoMovieGeometryConicHermiteField.projective(ops, patch, weights, clock);
      assert.ok(actual.point !== next.point, `${label} separate point arrays`);
      assert.ok(actual.logs !== next.logs, `${label} separate log arrays`);
    }
    for (const [k, patch] of patches) {
      const ops: IAutoMovieConicFieldJet.IAlgebra<IAutoMovieConicFieldJet.IJet> =
        AutoMovieGeometryConicFieldJet.AD;
      const source: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> =
        {
          ...patch,
          extent: ops.constant(patch.extent),
          deficit: ops.constant(patch.deficit),
          height: ops.constant(patch.height),
          native: ops.constant(patch.native),
          curvature: ops.constant(patch.curvature),
          points: patch.points.map(
            (
              p: readonly [number, number],
            ): readonly [
              IAutoMovieConicFieldJet.IJet,
              IAutoMovieConicFieldJet.IJet,
            ] => [ops.constant(p[0]), ops.constant(p[1])],
          ),
          weights: patch.weights.map(
            (v: number, i: number): IAutoMovieConicFieldJet.IJet => [
              v,
              v * ((i + 1) / 8),
              v * ((i - 1) / 16),
              v / 32,
              v / 64,
              -v / 128,
            ],
          ),
        };
      for (const clock of [-700, 0, 700]) {
        projective(
          AutoMovieGeometryConicFieldJet.NUMBER,
          patch,
          patch,
          clock,
          (value: number): number => value,
          `number k ${k}`,
        );
        projective(
          ops,
          source,
          patch,
          clock,
          (value: IAutoMovieConicFieldJet.IJet): number => value[0],
          `jet k ${k}`,
        );
      }
    }

    // 4.
    for (const aspect of [0.001, 1, 1000])
      for (const scale of [0.001, 1, 1000])
        for (const r of [1e-12, 0.05, Math.SQRT2 - 1, 0.9, 1 - Number.EPSILON])
          for (const phi of [
            0,
            1e-12,
            0.3,
            Math.PI / 4,
            Math.PI / 2 - 1e-12,
            Math.PI / 2,
          ]) {
            const a: number = aspect * scale;
            const ray: IAutoMovieConicArc.IRay | null =
              AutoMovieGeometryConicArc.locate(a, scale, r, phi);
            const label: string = `ray ${a}/${scale}/${r}/${phi}`;
            assert.ok(ray !== null && ray.native !== null, `${label} found`);
            const next: IAutoMovieConicArc.IRay | null =
              AutoMovieGeometryConicArc.locate(a, scale, r, phi);
            if (ray === null || next === null) continue;
            if (r === Math.SQRT2 - 1) {
              // The ellipse's own ray: point, unit tangent and radial jet.
              const [R, dR]: IAutoMoviePolarSector.Jet =
                ConstructionConicOracle.ellipse(a, scale, phi);
              const c: number = Math.cos(phi);
              const s: number = Math.sin(phi);
              const speed: number = Math.hypot(dR * c - R * s, dR * s + R * c);
              const ray4: string[] = [];
              ConstructionConicOracle.compare(
                ray4,
                `${label} point`,
                [ray.point[0], ray.point[1], 0],
                [R * c, R * s, 0],
                scale,
                2e-9,
              );
              ConstructionConicOracle.compare(
                ray4,
                `${label} tangent`,
                [ray.tangent[0], ray.tangent[1], 0],
                [(dR * c - R * s) / speed, (dR * s + R * c) / speed, 0],
                1,
                2e-9,
              );
              ConstructionConicOracle.compare(
                ray4,
                `${label} radial`,
                ray.radial,
                ConstructionConicOracle.ellipse(a, scale, phi),
                scale,
                2e-9,
              );
              assert.deepEqual(ray4, [], `${label} findings`);
            }
            assert.ok(ray.point !== next.point &&
                ray.tangent !== next.tangent &&
                ray.radial !== next.radial, `${label} separate arrays`);
          }
  });

  test("evaluates logSum, direction, ray, read and missing-clock refusals across scales", (): void => {
    const num = AutoMovieGeometryConicFieldJet.NUMBER;
    const ad = AutoMovieGeometryConicFieldJet.AD;

    // logSum: empty -> -Infinity, shifted large values avoid overflow.
    assert.equal(AutoMovieGeometryConicHermiteField.logSum(num, []), -Infinity);
    const shifted: number = AutoMovieGeometryConicHermiteField.logSum(num, [700, 700]);
    assert.ok(Math.abs(shifted - (700 + Math.LN2)) <= 1e-12);

    const ellipseShoulder: number = Math.SQRT2 - 1;
    for (const scale of [1e-2, 1, 1e2]) {
      const a: number = 2 * scale;
      const b: number = scale;
      const shared: number = 0.5 * (a / (b * b));
      const numPatchRes = AutoMovieGeometryConicHermite.create(a, b, ellipseShoulder, shared);
      const adPatchRes = AutoMovieGeometryConicHermite.prepare(
        ad,
        [a, 1, 0, 0, 0, 0],
        [b, 0, 1, 0, 0, 0],
        ad.constant(ellipseShoulder),
        ad.constant(shared),
      );
      if (!numPatchRes.success || numPatchRes.value === null)
        throw new Error("Expected numeric patch");
      if (!adPatchRes.success || adPatchRes.value === null)
        throw new Error("Expected AD patch");
      const patch = numPatchRes.value;
      const adPatch = adPatchRes.value;

      // Interior projective without clock throws.
      assert.throws(() =>
        AutoMovieGeometryConicHermiteField.projective(
          num,
          patch,
          patch.weights.map(num.log),
          null,
          "interior",
        ),
      );

      for (const share of [0, 0.5, 1]) {
        const located = AutoMovieGeometryConicHermite.locate(patch, share * patch.angle);
        assert.notEqual(located, null);
        if (located === null) continue;
        const proj = AutoMovieGeometryConicHermiteField.projective(
          num,
          patch,
          patch.weights.map(num.log),
          located.clock,
          located.position,
        );
        const dir = AutoMovieGeometryConicHermiteField.direction(
          num,
          patch,
          proj,
          located.position,
        );
        const normSq: number =
          dir.tangent[0] * dir.tangent[0] + dir.tangent[1] * dir.tangent[1];
        assert.ok(Math.abs(normSq - 1) <= 1e-12);

        const rayVal = AutoMovieGeometryConicHermiteField.ray(
          patch,
          proj,
          located.clock,
          located.position,
        );
        assert.notEqual(rayVal, null);

        const fieldRead = AutoMovieGeometryConicHermiteField.read(adPatch, located);
        assert.equal(fieldRead.success, true);
        if (fieldRead.success) {
          assert.ok(Math.abs(fieldRead.value.point[0][0] - located.point[0]) <= 1e-11 * scale);
          assert.ok(Math.abs(fieldRead.value.point[1][0] - located.point[1]) <= 1e-11 * scale);
        }
      }

      // Missing interior clock refuses cleanly in read().
      const interiorRay = AutoMovieGeometryConicHermite.locate(patch, 0.5 * patch.angle)!;
      const refused = AutoMovieGeometryConicHermiteField.read(adPatch, {
        ...interiorRay,
        clock: null,
      });
      assert.equal(refused.success, false);
    }
  });
});
