import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sampleHumanSclera } from "./sampleHumanSclera";

const WHITE: AutoMovieVector3Tuple = [0.94, 0.94, 0.95];

/** Radius of the globe over that of the iris, about 12 mm over 5.9 mm. */
const EQUATOR: number = 2.05;

/** Colours round a ring, by the angle from the wearer's right. */
function ring(radius: number, inside: (angle: number) => boolean = (): boolean => true): AutoMovieVector3Tuple[] {
  const colors: AutoMovieVector3Tuple[] = [];
  for (let k: number = 0; k < 3600; ++k) {
    const angle: number = 2 * Math.PI * (k + 0.5) / 3600;
    if (!inside(angle)) continue;
    const out: AutoMovieVector3Tuple = [0, 0, 0];
    sampleHumanSclera(radius * Math.cos(angle), radius * Math.sin(angle), 0.01, EQUATOR, WHITE, out);
    colors.push(out);
  }
  return colors;
}

function mean(colors: readonly AutoMovieVector3Tuple[], channel: number): number {
  return colors.reduce((sum: number, color: AutoMovieVector3Tuple): number => sum + color[channel]!, 0) / colors.length;
}

test("the white darkens at the limbus and reddens toward the corners of the eye", (): void => {
  const middle: AutoMovieVector3Tuple[] = ring(1.3);
  for (let c: number = 0; c < 3; ++c) assert.ok(mean(ring(1.01), c) < 0.9 * mean(middle, c));
  function redness(inside: (angle: number) => boolean): number {
    const colors: AutoMovieVector3Tuple[] = ring(1.9, inside);
    return mean(colors, 0) / mean(colors, 1);
  }
  const beside: number = redness((angle: number): boolean => Math.abs(Math.cos(angle)) > 0.9);
  const above: number = redness((angle: number): boolean => Math.abs(Math.cos(angle)) < 0.4);
  assert.ok(beside > 1.03 * above, `${beside} ${above}`);
});

test("vessels cross the white as thin red lines and leave the back of the globe alone", (): void => {
  // Above and below the iris, away from the red corners.
  const greens: number[] = ring(1.75, (angle: number): boolean => Math.abs(Math.cos(angle)) < 0.6).map((color: AutoMovieVector3Tuple): number => color[1])
    .sort((a: number, b: number): number => a - b);
  const plain: number = greens[Math.floor(greens.length / 2)]!;
  assert.ok(greens[0]! < 0.9 * plain);
  const share: number = greens.filter((green: number): boolean => green < 0.95 * plain).length / greens.length;
  assert.ok(share > 0 && share < 0.3, `${share}`);
  for (const color of ring(1.2 * EQUATOR)) assert.deepEqual(color, WHITE);
});
