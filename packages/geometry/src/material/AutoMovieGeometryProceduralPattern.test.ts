import assert from "node:assert/strict";
import type {
  IAutoMovieProceduralPattern,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryMaterial } from "./AutoMovieGeometryMaterial";
import { AutoMovieGeometryProceduralPattern } from "./AutoMovieGeometryProceduralPattern";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -5 },
  { x: 3, y: -4, z: 12 },
];

const SCALES: readonly number[] = [0.005, 0.1, 4];

const SAMPLE_POINTS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.13, -0.27, 0.41],
  [-1.7, 2.3, -0.9],
  [5.25, 0.75, 3.125],
];

const BASE_FRACTAL: IAutoMovieProceduralPattern.IFractal = {
  layer: 2,
  octaves: 3,
  lacunarity: 2,
  gain: 0.5,
};

function sampleAll(
  pattern: IAutoMovieProceduralPattern,
  scale: number,
  seed: number,
): number[] {
  return SAMPLE_POINTS.map((point: readonly [number, number, number]): number =>
    AutoMovieGeometryMaterial.proceduralPattern(
      { pattern, seed, scale },
      point,
    ),
  );
}

describe("AutoMovieGeometryProceduralPattern", (): void => {
  test("fractal produces bounded deterministic patterns across isotropic, stretched axes and scales", (): void => {
    const isotropic: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.fractal(BASE_FRACTAL);
    for (const scale of SCALES) {
      const a: number[] = sampleAll(isotropic, scale, 7);
      const b: number[] = sampleAll(isotropic, scale, 7);
      assert.deepEqual(a, b);
      assert.ok(a.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1));
      assert.equal(
        AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: isotropic, seed: 7, scale },
          [0, 0, 0],
        ),
        0.5,
      );
    }

    // Stretching along X multiplies only the transverse frequencies.
    const sample = (ratio: number, y: number, z: number): number =>
      AutoMovieGeometryMaterial.proceduralPattern({
        pattern: AutoMovieGeometryProceduralPattern.fractal({
          ...BASE_FRACTAL, stretch: { axis: { x: 1, y: 0, z: 0 }, ratio },
        }),
        seed: 11, scale: 1,
      }, [0.2, y, z]);
    const value = sample(8, -0.03, 0.07);
    assert.equal(value, sample(1, -0.24, 0.56));
    assert.notEqual(value, sample(1, -0.03, 0.07));

    for (const axis of AXES) {
      for (const ratio of [1, 8, 50]) {
        const stretched: IAutoMovieProceduralPattern =
          AutoMovieGeometryProceduralPattern.fractal({
            ...BASE_FRACTAL,
            stretch: { axis, ratio },
          });
        const values: number[] = sampleAll(stretched, 0.25, 11);
        assert.ok(
          values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
        );
      }
    }
  });

  test("joints mixes cell differences and fractal noise across shares and scales", (): void => {
    for (const share of [0, 0.25, 0.5, 1]) {
      const pattern: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.joints({
          ...BASE_FRACTAL,
          layer: 12,
          share,
        });
      for (const scale of SCALES) {
        const values: number[] = sampleAll(pattern, scale, 19);
        assert.ok(
          values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
        );
      }
    }
    const pureNoise: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.joints({
        ...BASE_FRACTAL,
        layer: 12,
        share: 1,
      });
    const matchedFractal: IAutoMovieProceduralPattern =
      AutoMovieGeometryProceduralPattern.fractal({
        ...BASE_FRACTAL,
        layer: 13,
      });
    for (const point of SAMPLE_POINTS) {
      const j: number = AutoMovieGeometryMaterial.proceduralPattern(
        { pattern: pureNoise, seed: 5, scale: 0.2 },
        point,
      );
      const f: number = AutoMovieGeometryMaterial.proceduralPattern(
        { pattern: matchedFractal, seed: 5, scale: 0.2 },
        point,
      );
      assert.ok(Math.abs(j - f) <= 1e-12);
    }
  });

  test("rings builds coaxial periodic rings along any nonzero axis and scale", (): void => {
    for (const axis of AXES) {
      const unperturbed: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.rings({
          ...BASE_FRACTAL,
          axis,
          amplitude: 0,
          wander: 4,
        });
      const frame: AutoMovieGeometryMaterial.IProceduralFrame =
        AutoMovieGeometryMaterial.proceduralFrame(axis);
      for (const scale of SCALES) {
        const onAxis: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.along[0] * 1.7 * scale,
            frame.along[1] * 1.7 * scale,
            frame.along[2] * 1.7 * scale,
          ],
        );
        const halfRing: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.across[0] * 0.5 * scale,
            frame.across[1] * 0.5 * scale,
            frame.across[2] * 0.5 * scale,
          ],
        );
        const fullRing: number = AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: unperturbed, seed: 3, scale },
          [
            frame.normal[0] * scale,
            frame.normal[1] * scale,
            frame.normal[2] * scale,
          ],
        );
        assert.ok(Math.abs(onAxis) <= 1e-12);
        assert.ok(Math.abs(halfRing - 1) <= 1e-12);
        assert.ok(Math.abs(fullRing) <= 1e-12);
      }

      const perturbed: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.rings({
          ...BASE_FRACTAL,
          axis,
          amplitude: 0.35,
          wander: 3,
        });
      const values: number[] = sampleAll(perturbed, 0.1, 29);
      assert.ok(
        values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
      );
    }
  });

  test("weave alternates warp and weft threads across arbitrary axes, jitter and scales", (): void => {
    for (const axis of AXES) {
      const clean: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.weave({
          axis,
          jitter: 0,
          layer: 20,
        });
      const frame: AutoMovieGeometryMaterial.IProceduralFrame =
        AutoMovieGeometryMaterial.proceduralFrame(axis);
      for (const scale of SCALES) {
        const corner: [number, number, number] = [
          (2 * frame.along[0] + 3 * frame.across[0]) * scale,
          (2 * frame.along[1] + 3 * frame.across[1]) * scale,
          (2 * frame.along[2] + 3 * frame.across[2]) * scale,
        ];
        const center: [number, number, number] = [
          (2.5 * frame.along[0] + 3.5 * frame.across[0]) * scale,
          (2.5 * frame.along[1] + 3.5 * frame.across[1]) * scale,
          (2.5 * frame.along[2] + 3.5 * frame.across[2]) * scale,
        ];
        assert.ok(
          Math.abs(
            AutoMovieGeometryMaterial.proceduralPattern(
              { pattern: clean, seed: 4, scale },
              corner,
            ),
          ) <= 1e-12,
        );
        assert.ok(
          Math.abs(
            AutoMovieGeometryMaterial.proceduralPattern(
              { pattern: clean, seed: 4, scale },
              center,
            ) - 1,
          ) <= 1e-12,
        );
      }

      const jittered: IAutoMovieProceduralPattern =
        AutoMovieGeometryProceduralPattern.weave({
          axis,
          jitter: 0.25,
          layer: 20,
        });
      const values: number[] = sampleAll(jittered, 0.05, 41);
      assert.ok(
        values.every((v: number): boolean => Number.isFinite(v) && v >= 0 && v <= 1),
      );
    }
  });

  test("omits zero-weight noise, cell, and random branches from generated pattern trees", (): void => {
    const countType = (node: IAutoMovieProceduralPattern, kind: IAutoMovieProceduralPattern["type"]): number => {
      let total: number = node.type === kind ? 1 : 0;
      if ("of" in node) {
        const children = Array.isArray(node.of) ? node.of : [node.of];
        for (const child of children) total += countType(child, kind);
      }
      if ("at" in node && node.at) {
        total += countType(node.at.x, kind) + countType(node.at.y, kind) + countType(node.at.z, kind);
      }
      return total;
    };

    const pureCells = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 12, share: 0 });
    assert.equal(countType(pureCells, "noise"), 0);
    assert.equal(countType(pureCells, "cells"), 2);

    const pureNoise = AutoMovieGeometryProceduralPattern.joints({ ...BASE_FRACTAL, layer: 12, share: 1 });
    assert.equal(countType(pureNoise, "cells"), 0);
    assert.equal(countType(pureNoise, "noise"), 1);

    const unperturbedRings = AutoMovieGeometryProceduralPattern.rings({
      ...BASE_FRACTAL, axis: { x: 0, y: 1, z: 0 }, amplitude: 0, wander: 4,
    });
    assert.equal(countType(unperturbedRings, "noise"), 0);

    const cleanWeave = AutoMovieGeometryProceduralPattern.weave({
      axis: { x: 1, y: 0, z: 0 }, jitter: 0, layer: 20,
    });
    assert.equal(countType(cleanWeave, "random"), 0);
  });
});
