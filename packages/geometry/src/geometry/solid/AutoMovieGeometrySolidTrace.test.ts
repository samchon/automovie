import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidBody } from "./AutoMovieGeometrySolidBody";
import { AutoMovieGeometrySolidBodyMerge } from "./AutoMovieGeometrySolidBodyMerge";
import { AutoMovieGeometrySolidIntersectionTrace } from "./AutoMovieGeometrySolidIntersectionTrace";
import { AutoMovieGeometrySolidTraceSolve } from "./AutoMovieGeometrySolidTraceSolve";
import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";
import type { IAutoMovieSolidTraceLaw } from "./IAutoMovieSolidTraceLaw";

function makeCylinder(
  name: string,
  radius: number,
  domain: [number, number],
  axisA: AutoMovieVector3Tuple,
  axisB: AutoMovieVector3Tuple,
  axisC: AutoMovieVector3Tuple,
  orientation: 1 | -1,
  periodic: boolean = true,
): IAutoMovieSolidSurface {
  return {
    name,
    ...(periodic ? { period: 2 * Math.PI } : {}),
    domain,
    orientation,
    jet: (u: number, v: number) => {
      const c: number = AutoMovieGeometryMath.cos(v);
      const s: number = AutoMovieGeometryMath.sin(v);
      return {
        success: true,
        value: {
          p: AutoMovieGeometrySolidVector.combine([
            [u, axisA],
            [radius * c, axisB],
            [radius * s, axisC],
          ]),
          u: axisA,
          v: AutoMovieGeometrySolidVector.combine([
            [-radius * s, axisB],
            [radius * c, axisC],
          ]),
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: AutoMovieGeometrySolidVector.combine([
            [-radius * c, axisB],
            [-radius * s, axisC],
          ]),
        },
      };
    },
  };
}

const phaseLaw: IAutoMovieSolidTraceLaw.ILaw = {
  g: (_p: AutoMovieVector3Tuple, phi: number, t: number): number => phi - t,
  grad: (): [AutoMovieVector3Tuple, number] => [[0, 0, 0], 1],
  gt: (): number => -1,
  extra: (): number => 0,
  angle: (): number => 0,
};

describe("AutoMovieGeometrySolidIntersectionTrace, SolidTraceSolve & SolidBodyMerge", (): void => {
  test("verifies SolidIntersectionTrace and SolidTraceSolve across scales, axes and refusals", (): void => {
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
      ],
      [
        [1, 0, 0],
        [0, 0, 1],
        [0, -1, 0],
      ],
    ];
    for (const scale of [0.5, 2.5]) {
      for (const [axisA, axisB, axisC] of frames) {
        const hostSurface = makeCylinder(
          `host-${scale}`,
          20 * scale,
          [-40 * scale, 40 * scale],
          axisA,
          axisB,
          axisC,
          -1,
        );
        const partSurface = makeCylinder(
          `part-${scale}`,
          8 * scale,
          [0, 40 * scale],
          axisB,
          axisA,
          axisC,
          1,
        );

        // SolidIntersectionTrace.atlas & beyond
        const singleAtlas = AutoMovieGeometrySolidIntersectionTrace.atlas({
          type: "surface",
          surface: hostSurface,
        });
        assert.equal(singleAtlas.faces.length, 1);
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.atlas({
            type: "atlas",
            atlas: singleAtlas,
          }),
          singleAtlas,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.beyond(hostSurface, 0).success,
          true,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.beyond(hostSurface, 100 * scale)
            .success,
          false,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.beyond(hostSurface, Number.NaN)
            .success,
          false,
        );

        // SolidTraceSolve.solve, advance, shifted
        const tol: number = 1e-7 * scale;
        const p0 = AutoMovieGeometrySolidTraceSolve.solve(
          partSurface,
          singleAtlas,
          phaseLaw,
          0,
          [20 * scale, 0, 8 * scale, 0],
          0,
          tol,
        );
        assert.ok(p0 !== null);
        if (p0 === null) continue;
        const p1 = AutoMovieGeometrySolidTraceSolve.advance(
          partSurface,
          singleAtlas,
          phaseLaw,
          p0,
          Math.PI / 4,
          tol,
        );
        assert.ok(p1 !== null);
        if (p1 !== null) {
          assert.ok(Math.abs(p1.t - Math.PI / 4) <= 1e-12);
          assert.ok(Math.abs(p1.phi - Math.PI / 4) <= 1e-7);
        }
        assert.equal(
          AutoMovieGeometrySolidTraceSolve.shifted(p0, 0, 0, 0),
          p0,
        );
        const shifted = AutoMovieGeometrySolidTraceSolve.shifted(
          p0,
          2 * Math.PI,
          2 * Math.PI,
          2 * Math.PI,
        );
        assert.ok(Math.abs(shifted.t - (p0.t + 2 * Math.PI)) <= 1e-12);

        // SolidTraceSolve refusals: NaN tolerance, NaN target, observation on failed solve.
        assert.equal(
          AutoMovieGeometrySolidTraceSolve.solve(
            partSurface,
            singleAtlas,
            phaseLaw,
            0,
            [20 * scale, 0, 8 * scale, 0],
            0,
            Number.NaN,
          ),
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidTraceSolve.advance(
            partSurface,
            singleAtlas,
            phaseLaw,
            p0,
            Number.NaN,
            tol,
          ),
          null,
        );
        const obs: AutoMovieGeometrySolidTraceSolve.IObservation = {
          failure: null,
          trial: null,
          meeting: null,
          step: null,
        };
        assert.equal(
          AutoMovieGeometrySolidTraceSolve.solve(
            partSurface,
            singleAtlas,
            phaseLaw,
            Number.NaN,
            [20 * scale, 0, 8 * scale, 0],
            0,
            tol,
            obs,
          ),
          null,
        );
        assert.ok(obs.failure !== null);

        // SolidIntersectionTrace.create
        const traced = AutoMovieGeometrySolidIntersectionTrace.create(
          {
            part: partSurface,
            host: { type: "surface", surface: hostSurface },
            seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
            count: 16,
            tolerance: tol,
            grazing: 0.05,
          },
          64,
          16,
        );
        assert.ok(traced.curve !== null);
        if (traced.curve !== null) {
          assert.equal(traced.curve.points.length, 16);
          const atMid = traced.curve.at(Math.PI / 3);
          assert.ok(atMid !== null);
          const atNextTurn = traced.curve.at(2 * Math.PI + Math.PI / 3);
          assert.ok(atNextTurn !== null);
        }

        // SolidIntersectionTrace.create refusals: non-periodic, bad count, NaN tolerance.
        const openPart = makeCylinder(
          "open",
          8 * scale,
          [0, 40 * scale],
          axisB,
          axisA,
          axisC,
          1,
          false,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.create(
            {
              part: openPart,
              host: { type: "surface", surface: hostSurface },
              seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
              count: 16,
              tolerance: tol,
              grazing: 0.05,
            },
            64,
            16,
          ).curve,
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.create(
            {
              part: partSurface,
              host: { type: "surface", surface: hostSurface },
              seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
              count: Number.NaN,
              tolerance: tol,
              grazing: 0.05,
            },
            64,
            16,
          ).curve,
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidIntersectionTrace.create(
            {
              part: partSurface,
              host: { type: "surface", surface: hostSurface },
              seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
              count: 16,
              tolerance: Number.NaN,
              grazing: 0.05,
            },
            64,
            16,
          ).curve,
          null,
        );
      }
    }
  });

  test("verifies SolidBodyMerge.atlas, kept and merge across scales, axes and refusals", (): void => {
    for (const scale of [0.5, 2]) {
      const hostSurface = makeCylinder(
        `body-host-${scale}`,
        20 * scale,
        [-40 * scale, 40 * scale],
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
        -1,
      );
      const partSurface = makeCylinder(
        `body-part-${scale}`,
        8 * scale,
        [0, 40 * scale],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, -1],
        1,
      );
      const phases: number[] = Array.from(
        { length: 16 },
        (_: unknown, k: number): number => (2 * Math.PI * k) / 16,
      );
      const body = AutoMovieGeometrySolidBody.create(`assembly-${scale}`, [
        {
          surface: hostSurface,
          stations: [-40 * scale, 0, 40 * scale],
          phases,
        },
      ]);

      // SolidBodyMerge.atlas & kept before merge
      const fullAtlas = AutoMovieGeometrySolidBodyMerge.atlas(body);
      assert.deepEqual(fullAtlas.index, [0]);
      const emptyAtlas = AutoMovieGeometrySolidBodyMerge.atlas(body, 0);
      assert.deepEqual(emptyAtlas.index, []);
      const keptBefore = AutoMovieGeometrySolidBodyMerge.kept(
        body.faces[0]!,
        0,
        0,
      );
      assert.equal(keptBefore.success && keptBefore.value === true, true);

      // Refusal: invalid/NaN/fractional part index rolls back cleanly.
      const beforeFaces: number = body.faces.length;
      const beforePos: number = body.mesh.positions.length;
      for (const badIndex of [-1, 5, Number.NaN, 0.5]) {
        const bad = AutoMovieGeometrySolidBodyMerge.merge(body, {
          name: "bad-index",
          kind: "merge",
          part: { type: "index", index: badIndex },
          join: {
            seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
            count: 16,
            tolerance: 1e-6 * scale,
            grazing: 0.05,
            width: {
              host: () => 3 * scale,
              part: { type: "sampled", width: () => 3 * scale },
            },
          },
          count: 16,
          rows: 4,
        });
        assert.equal(bad.success, false);
        assert.equal(bad.value.blend, null);
        assert.equal(body.faces.length, beforeFaces);
        assert.equal(body.mesh.positions.length, beforePos);
      }

      // Valid merge onto body adds part + blend and trims host with a hole cycle.
      const merged = AutoMovieGeometrySolidBodyMerge.merge(body, {
        name: `merge-${scale}`,
        kind: "merge",
        part: {
          type: "face",
          face: {
            surface: partSurface,
            stations: [0, 20 * scale, 40 * scale],
            phases,
          },
        },
        join: {
          seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
          count: 16,
          tolerance: 1e-6 * scale,
          grazing: 0.05,
          width: {
            host: () => 3 * scale,
            part: { type: "sampled", width: () => 3 * scale },
          },
        },
        count: 16,
        rows: 4,
      });
      assert.equal(merged.success, true);
      assert.ok(merged.value.blend !== null);
      assert.equal(body.faces.length, 3);
      assert.equal(body.faces[0]!.cycles.length, 1);

      // SolidBodyMerge.kept distinguishes the cut hole interior from kept host skin.
      const insideHole = AutoMovieGeometrySolidBodyMerge.kept(
        body.faces[0]!,
        0,
        0,
      );
      const outsideHole = AutoMovieGeometrySolidBodyMerge.kept(
        body.faces[0]!,
        30 * scale,
        0,
      );
      assert.equal(insideHole.success && insideHole.value === false, true);
      assert.equal(outsideHole.success && outsideHole.value === true, true);
      // Frozen atlas taken before merge still sees the host untrimmed.
      const frozenKept = fullAtlas.atlas.kept(0, 0, 0);
      assert.equal(frozenKept.success && frozenKept.value === true, true);
    }
  });
});
