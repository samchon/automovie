import { nclose } from "@automovie/config";
import type { IAutoMovieHumanScalpHair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { prepareHumanScalpHair } from "./prepareHumanScalpHair";

const crop: IAutoMovieHumanScalpHair = {
  length: 18, color: "brown", style: "crop", hairline: "round", curl: "I",
};

function hemisphere(a: number, v: number): IHumanScalpSample {
  const x: number = Math.cos(a);
  const z: number = Math.sin(a);
  const s: number = Math.sin(v * Math.PI / 2);
  const c: number = Math.cos(v * Math.PI / 2);
  const normal: [number, number, number] = [c * x, s, c * z];
  return {
    position: [0.1 * normal[0], 0.1 * s, 0.1 * normal[2]],
    normal,
    tangent: [-s * x, c, -s * z],
  };
}

test("swept cap has no repeated projected rings and retains a cross-crown footprint", (): void => {
  // The area of a spherical zone equals its height times the equatorial
  // circumference. Equal-area cells put one root in each equal-height bin.
  const count: number = 1601;
  const bins: Set<number> = new Set();
  let reads: number = 0;
  const surface: IHumanScalpSurface = {
    generation: {},
    sample(a: number, v: number): IHumanScalpSample {
      ++reads;
      return hemisphere(a, v);
    },
  };
  const result: IHumanScalpHair = prepareHumanScalpHair(surface, crop, {
    rings: 24, sectors: 128, width: 0.018, rise: 25 * Math.PI / 180,
    sweep: {
      boundary: (): number => Math.PI / 2,
      minimumRise: 4 * Math.PI / 180, turn: Math.PI / 6, spread: 50 * Math.PI / 180,
    },
  })!;
  const p: number[] = result.create("cards").positions;
  let nearest: number = 0;
  let coverage: number = 0;
  for (let i: number = 0; i < p.length; i += 12) {
    const y: number = (p[i + 1] + p[i + 4]) / 2;
    bins.add(Math.floor(count * y / 0.1));
    if (y > nearest) {
      nearest = y;
      coverage = Math.hypot(p[i + 9] - p[i], p[i + 11] - p[i + 2]);
    }
  }
  assert.equal(reads, count);
  assert.equal(bins.size, count);
  // The nearest stratum is within two degrees of the pole. The growth
  // direction is at most 25 degrees above its local tangent plane.
  assert.ok(coverage >= 0.018 * Math.cos(27 * Math.PI / 180));
});

test("a short cut combs a full-length top back from a left part over the crop's roots and tapers back and sides", (): void => {
  let reads: number = 0;
  const surface: IHumanScalpSurface = {
    generation: {},
    sample(a: number, v: number): IHumanScalpSample {
      ++reads;
      return hemisphere(a, v);
    },
  };
  // Fixed tilt and no dispersion expose the styled direction itself.
  const layout: IHumanScalpLayout = {
    rings: 24, sectors: 128, width: 0.018, rise: 0.3,
    sweep: { boundary: (): number => Math.PI / 2, minimumRise: 0.3, turn: 0, spread: 0 },
  };
  const roots: number[] = prepareHumanScalpHair(surface, crop, layout)!.create("cards").positions;
  const p: number[] = prepareHumanScalpHair(surface, { ...crop, style: "short" }, layout)!
    .create("cards").positions;
  assert.equal(reads, 2 * 1601);
  const left: number[] = [];
  const right: number[] = [];
  let shortest: number = Infinity;
  let front: number = 0;
  let flank: number = 0;
  for (let i: number = 0; i < p.length; i += 12) {
    const r: number[] = [];
    const d: number[] = [];
    for (let k: number = 0; k < 3; ++k) {
      r.push((p[i + k] + p[i + 3 + k]) / 2);
      d.push(p[i + 9 + k] - p[i + k]);
      // Picometre roundoff of metre-scale affine coordinates.
      assert.ok(nclose(r[k], (roots[i + k] + roots[i + 3 + k]) / 2, 1e-12));
    }
    const length: number = Math.hypot(...d);
    const radius: number = Math.acos(Math.min(1, r[1] / 0.1)) / (Math.PI / 2);
    const forward: number = r[0] / Math.hypot(r[0], r[2]);
    shortest = Math.min(shortest, length);
    // The upper half of the cap and the forehead keep the authored length.
    if (radius < 0.5) assert.ok(nclose(length, 0.018, 1e-12));
    if (forward >= 0.95) {
      ++front;
      assert.ok(length >= 0.9 * 0.018);
    }
    // Back and sides near the hairline approach a third and grow down.
    if (radius >= 0.95 && forward <= 0) {
      ++flank;
      assert.ok(length <= 0.4 * 0.018);
    }
    if (radius >= 0.9 && forward <= 0) assert.ok(d[1] < 0);
    // The anterior top combs back, each side away from one part line.
    if (radius < 0.5 && r[0] >= 0.03) {
      assert.ok(d[0] < 0);
      (d[2] < 0 ? left : right).push(r[2] / 0.1);
    }
  }
  assert.ok(front > 0 && flank > 0 && left.length > 0 && right.length > 0);
  assert.ok(shortest >= 0.018 / 3 - 1e-12);
  assert.ok(Math.max(...left) < Math.min(...right));
  assert.ok(Math.min(...right) < 0);
});

test("invalid sweep parameters fail before any contact query", (): void => {
  let reads: number = 0;
  const surface: IHumanScalpSurface = {
    generation: {},
    sample(a: number, v: number): IHumanScalpSample {
      ++reads;
      return hemisphere(a, v);
    },
  };
  const sweep: NonNullable<IHumanScalpLayout["sweep"]> = {
    boundary: (): number => Math.PI / 2,
    minimumRise: 0.1, turn: 0.3, spread: 0.8, bundles: 3,
  };
  const cases: Partial<typeof sweep>[] = [
    { minimumRise: 0 }, { minimumRise: 0.41 }, { turn: Infinity },
    { spread: -0.1 }, { spread: Math.PI + 0.1 },
  ];
  for (const invalid of cases)
    assert.throws((): IHumanScalpHair | null => prepareHumanScalpHair(surface, crop, {
      rings: 3, sectors: 6, width: 0.018, rise: 0.4, sweep: { ...sweep, ...invalid },
    }), /flow angles/);
  for (const limit of [NaN, 0, Math.PI, Number.MIN_VALUE])
    assert.throws((): IHumanScalpHair | null => prepareHumanScalpHair(surface, crop, {
      rings: 3, sectors: 6, width: 0.018, rise: 0.4,
      sweep: { ...sweep, boundary: (): number => limit },
    }), /boundary|solid angle/);
  assert.equal(reads, 0);
});

test("separate subbundles share the atlas without increasing direct stroke count or area", (): void => {
  const surface: IHumanScalpSurface = { generation: {}, sample: hemisphere };
  const prepare: (bundles: 1 | 3) => IHumanScalpHair = (bundles: 1 | 3): IHumanScalpHair =>
    prepareHumanScalpHair(surface, crop, {
      rings: 24, sectors: 128, width: 0.018, rise: 0.4,
      sweep: {
        boundary: (): number => Math.PI / 2,
        minimumRise: 0.1, turn: 0.3, spread: 0.8, bundles,
      },
    })!;
  const original: IHumanScalpHair = prepare(1);
  const divided: IHumanScalpHair = prepare(3);
  assert.equal(divided.guides, 4803);
  const cards: ReturnType<typeof divided.create> = divided.create("cards");
  const direct: ReturnType<typeof divided.create> = divided.create("direct");
  assert.equal(cards.indices!.length, 9606 * 3);
  assert.equal(direct.indices!.length, original.create("direct").indices!.length);
  assert.ok(direct.indices!.every((i: number): boolean => i >= 0 && i < 65535));
  for (let i: number = 0; i < divided.guides; ++i) {
    const a: number = 8 * i;
    const u0: number = cards.uvs![a];
    const u1: number = cards.uvs![a + 2];
    // Each group owns 96 whole columns on the 288-column coverage map.
    assert.equal(Math.round(u0 * 288), 96 * (i % 3));
    assert.equal(Math.round(u1 * 288), 96 * (i % 3 + 1));
    const p: number[] = cards.positions;
    const b: number = 12 * i;
    // A picometre absorbs roundoff of metre-scale affine coordinates.
    assert.ok(nclose(Math.hypot(
      p[b + 3] - p[b], p[b + 4] - p[b + 1], p[b + 5] - p[b + 2],
    ), 0.006, 1e-12));
    for (let j: number = 12 * i; j < 12 * (i + 1); ++j) {
      const u: number = direct.uvs![2 * j];
      const v: number = direct.uvs![2 * j + 1];
      assert.ok(u > u0 && u < u1 && v >= 0 && v <= 1);
      for (let k: number = 0; k < 3; ++k) {
        const x: number = p[b + k];
        const expected: number = x + (u - u0) / (u1 - u0) * (p[b + 3 + k] - x) +
          v * (p[b + 9 + k] - x);
        assert.ok(nclose(direct.positions[3 * j + k], expected, 1e-12));
      }
    }
  }
});
