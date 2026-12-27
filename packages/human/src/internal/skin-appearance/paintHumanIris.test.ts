import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieHumanIrisColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanEyeLook } from "./IHumanEyeLook";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { paintHumanIris } from "./paintHumanIris";

/** Radii in millimetres on a 12 mm globe: pupil 2, limbus 5.85. */
const RINGS: readonly number[] = Array.from({ length: 70 }, (_: unknown, i: number): number => i / 10);

/** Spokes about the gaze axis. */
const SPOKES: number = 96;

/**
 * Concentric front rings on a sphere of `radius` mm about its centre, then the
 * back pole and one equator vertex. Ring radii scale with `radius / 12`.
 */
function globe(radius: number): number[] {
  const positions: number[] = [];
  for (const ring of RINGS)
    for (let spoke: number = 0; spoke < SPOKES; ++spoke) {
      const mm: number = (ring * radius) / 12;
      const angle: number = (2 * Math.PI * spoke) / SPOKES;
      positions.push(
        Math.sqrt(radius * radius - mm * mm) / 1000,
        (mm * AutoMovieGeometryMath.sin(angle)) / 1000,
        (mm * AutoMovieGeometryMath.cos(angle)) / 1000,
      );
    }
  positions.push(-radius / 1000, 0, 0, 0, radius / 1000, 0);
  return positions;
}

/** The usual eye in one colour. */
function look(palette: IHumanIrisPalette, seed: number = 0): IHumanEyeLook {
  return { palette, pattern: HUMAN_EYE_PATTERN, seed };
}

/** Mean colour over the rings whose radius lies in `[from, to]` mm. */
function mean(factors: Float32Array, from: number, to: number): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  let count: number = 0;
  RINGS.forEach((ring: number, i: number): void => {
    if (ring < from || ring > to) return;
    for (let spoke: number = 0; spoke < SPOKES; ++spoke, ++count)
      for (let k: number = 0; k < 3; ++k) sum[k] += factors[3 * (i * SPOKES + spoke) + k]!;
  });
  return [sum[0] / count, sum[1] / count, sum[2] / count];
}

function luminance(colour: readonly [number, number, number]): number {
  return 0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2];
}

const CATEGORIES: [AutoMovieHumanIrisColor, IHumanIrisPalette][] =
  Object.entries(HUMAN_IRIS_PALETTE) as [AutoMovieHumanIrisColor, IHumanIrisPalette][];

test("every category keeps the pupil, limbal ring and sclera on the anatomical radii", (): void => {
  assert.equal(CATEGORIES.length, 7);
  for (const [color, palette] of CATEGORIES) {
    const factors: Float32Array = paintHumanIris(globe(12), look(palette));
    // UMA's own assertion on the pupil: every channel below 0.01.
    for (const value of mean(factors, 0, 1.5)) assert.ok(value < 0.01, `${color} pupil ${value}`);
    const stroma: number = luminance(mean(factors, 4, 5));
    assert.ok(stroma > 0.5 * luminance(palette.stroma), `${color} stroma`);
    assert.ok(luminance(mean(factors, 5.6, 5.7)) < 0.75 * stroma, `${color} ring`);
    for (const value of mean(factors, 6.5, 7)) assert.equal(value, 1, `${color} sclera`);
    for (const value of factors.slice(-6)) assert.equal(value, 1, `${color} back`);
    for (const value of factors) assert.ok(value >= 0 && value <= 1, `${color} gamut`);
  }
});

test("the outer stroma keeps each category's hue", (): void => {
  for (const [color, palette] of CATEGORIES) {
    // Beyond the collarette every multiplier is grey, so channel ratios survive.
    const outer: [number, number, number] = mean(paintHumanIris(globe(12), look(palette)), 5, 5.2);
    for (const k of [0, 1] as const)
      assert.ok(
        nclose(outer[k] / outer[2], palette.stroma[k] / palette.stroma[2], 1e-4 * (1 + palette.stroma[k] / palette.stroma[2])),
        `${color} channel ${k}`,
      );
  }
  const hazel: Float32Array = paintHumanIris(globe(12), look(HUMAN_IRIS_PALETTE.hazel));
  const inner: [number, number, number] = mean(hazel, 2.6, 2.8);
  const outer: [number, number, number] = mean(hazel, 5, 5.2);
  assert.ok(inner[0] / inner[1] > outer[0] / outer[1]);
});

test("the pattern scales with the globe and does not depend on the category", (): void => {
  const reference: Float32Array = paintHumanIris(globe(12), look(HUMAN_IRIS_PALETTE.green));
  for (const radius of [10.5, 13]) {
    const factors: Float32Array = paintHumanIris(globe(radius), look(HUMAN_IRIS_PALETTE.green));
    assert.equal(factors.length, reference.length);
    for (let i: number = 0; i < reference.length; ++i)
      assert.ok(nclose(factors[i]!, reference[i]!, 1e-6), `${radius} mm at ${i}`);
  }
  // Beyond the collarette, a category only scales one shared pattern.
  const blue: Float32Array = paintHumanIris(globe(12), look(HUMAN_IRIS_PALETTE.blue));
  const scale: number = HUMAN_IRIS_PALETTE.blue.stroma[1] / HUMAN_IRIS_PALETTE.green.stroma[1];
  let spread: number = 0;
  for (let spoke: number = 0; spoke < SPOKES; ++spoke) {
    const at: number = 3 * (50 * SPOKES + spoke) + 1;
    assert.ok(nclose(blue[at]!, reference[at]! * scale, 1e-6), `spoke ${spoke}`);
    spread = Math.max(spread, Math.abs(reference[at]! - reference[3 * 50 * SPOKES + 1]!));
  }
  assert.ok(spread > 0);
  // Another seed is another eye.
  assert.notDeepEqual(paintHumanIris(globe(12), look(HUMAN_IRIS_PALETTE.green, 7)), reference);
  assert.throws((): Float32Array => paintHumanIris([0.01, 0, 0], look(HUMAN_IRIS_PALETTE.blue)), /positive radius/u);
});
