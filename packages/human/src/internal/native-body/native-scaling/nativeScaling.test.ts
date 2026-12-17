import { nclose } from "@automovie/config";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expect, it } from "vitest";

import { buildHumanWallScaleProfile } from "./buildHumanWallScaleProfile";
import { computeHumanEyeChamberShift } from "./computeHumanEyeChamberShift";
import { reflectHumanViewAxis } from "./reflectHumanViewAxis";

describe("buildHumanWallScaleProfile", () => {
  it("pins shoulder-station lateral breadth to skeletal ratio while keeping interpolated chest depth", () => {
    const sites: readonly (readonly [number, AutoMovieVector2Tuple])[] = [
      [100, [1.2, 1.3]],
      [300, [1.4, 1.5]],
      [500, [1.0, 1.0]],
    ];
    const profile: (station: number) => AutoMovieVector2Tuple =
      buildHumanWallScaleProfile(sites, 400, 1.02);

    const atShoulder: AutoMovieVector2Tuple = profile(400);
    // Depth stays at the smooth midpoint between 1.4 (300) and 1.0 (500) -> 1.2.
    expect(atShoulder[0]).toBeCloseTo(1.2, 6);
    // Breadth is pinned to skeletal shoulder ratio 1.02 rather than tissue 1.25.
    expect(atShoulder[1]).toBeCloseTo(1.02, 12);
    // Original caliper sites retain their declared values.
    expect(profile(300)[0]).toBeCloseTo(1.4, 12);
    expect(profile(300)[1]).toBeCloseTo(1.5, 12);
  });

  it("refuses empty site lists or non-positive shoulder breadth ratios", () => {
    expect((): ((s: number) => AutoMovieVector2Tuple) =>
      buildHumanWallScaleProfile([], 400, 1.0),
    ).toThrow();
    expect((): ((s: number) => AutoMovieVector2Tuple) =>
      buildHumanWallScaleProfile([[100, [1, 1]]], 200, 0),
    ).toThrow();
  });
});

describe("computeHumanEyeChamberShift", () => {
  it("a turned head uses its own forward axis and keeps the full displacement", (): void => {
    const shift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
      [0, 0, 7],
      [0, 0, 5],
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        p[2] === 7 ? [-4, 5, 9] : [6, -3, 6],
      [0, 0, 1],
    );
    // All coordinates and translations here are exactly representable.
    assert.ok(nclose(shift[0], 6, 0));
    assert.ok(nclose(shift[1], -3, 0));
    assert.ok(nclose(shift[2], 1, 0));
  });

  it("nonfinite projections cannot silently select the other chamber landmark", (): void => {
    for (const invalid of [Number.NaN, Infinity, -Infinity])
      for (const position of [0, 1, 2])
        assert.throws(
          (): AutoMovieVector3Tuple =>
            computeHumanEyeChamberShift(
              [10, 0, 0],
              [7, 0, 0],
              (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
                p[0] === [10, 7][position] ? [p[0], invalid, 0] : p,
              [position === 2 ? invalid : 1, 0, 0],
            ),
          /finite/,
        );
  });

  it("selects the posterior-most shift along headForward under expansion and contraction", () => {
    const apex: AutoMovieVector3Tuple = [100, 500, 30];
    const lens: AutoMovieVector3Tuple = [92, 500, 30];
    const forward: AutoMovieVector3Tuple = [1, 0, 0];

    // Expansion (scale x by 1.2): apex shifts +20, lens shifts +18.4 -> selects lens (+18.4).
    const expandShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
      apex,
      lens,
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        p[0] * 1.2,
        p[1],
        p[2],
      ],
      forward,
    );
    expect(expandShift[0]).toBeCloseTo(18.4, 10);

    // Contraction (scale x by 0.8): apex shifts -20, lens shifts -18.4 -> selects apex (-20).
    const contractShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
      apex,
      lens,
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        p[0] * 0.8,
        p[1],
        p[2],
      ],
      forward,
    );
    expect(contractShift[0]).toBeCloseTo(-20, 10);
  });

  it("refuses a zero headForward vector", () => {
    expect((): AutoMovieVector3Tuple =>
      computeHumanEyeChamberShift(
        [10, 0, 0],
        [5, 0, 0],
        (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => p,
        [0, 0, 0],
      ),
    ).toThrow();
  });
});

describe("reflectHumanViewAxis", () => {
  it("is an exact involution that mirrors z and preserves right-handedness", () => {
    const baseAxis: IAutoMovieViewAxis.IAxis = {
      at: (s: number): IAutoMovieLoftSectionFrame => ({
        origin: [10 + 2 * s, 20 + 3 * s, 30 + s],
        u: [1, 0, 0],
        v: [0, 0, 1],
      }),
      jet: (s: number): IAutoMovieViewAxisJet.IJet => ({
        value: {
          origin: [10 + 2 * s, 20 + 3 * s, 30 + s],
          u: [1, 0, 0],
          v: [0, 0, 1],
        },
        first: {
          origin: [2, 3, 1],
          u: [0, 0, 0],
          v: [0, 0, 0],
        },
        second: {
          origin: [0, 0, 0],
          u: [0, 0, 0],
          v: [0, 0, 0],
        },
      }),
    };

    const once: IAutoMovieViewAxis.IAxis = reflectHumanViewAxis(baseAxis);
    const frameOnce: IAutoMovieLoftSectionFrame = once.at(4);
    expect(frameOnce.origin).toEqual([18, 32, -34]);
    expect(frameOnce.u[0]).toBeCloseTo(1, 12);
    expect(frameOnce.u[1]).toBeCloseTo(0, 12);
    expect(frameOnce.u[2]).toBeCloseTo(0, 12);
    expect(frameOnce.v[0]).toBeCloseTo(0, 12);
    expect(frameOnce.v[1]).toBeCloseTo(0, 12);
    expect(frameOnce.v[2]).toBeCloseTo(1, 12);

    const jetOnce: IAutoMovieViewAxisJet.IJet | null = once.jet?.(4) ?? null;
    expect(jetOnce?.first.origin).toEqual([2, 3, -1]);

    // Involution: reflecting twice returns the exact original frame and derivatives.
    const twice: IAutoMovieViewAxis.IAxis = reflectHumanViewAxis(once);
    const frameTwice: IAutoMovieLoftSectionFrame = twice.at(4);
    expect(frameTwice.origin).toEqual([18, 32, 34]);
    expect(frameTwice.u[0]).toBe(1);
    expect(frameTwice.v[2]).toBe(1);
    expect(twice.jet?.(4)?.first.origin).toEqual([2, 3, 1]);
  });
});
