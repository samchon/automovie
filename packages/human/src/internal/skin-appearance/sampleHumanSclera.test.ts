import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { growHumanVessels } from "./growHumanVessels";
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
    sampleHumanSclera(radius * Math.cos(angle), radius * Math.sin(angle), EQUATOR, WHITE, out);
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

test("the back of the globe keeps the prepared white", (): void => {
  for (const color of ring(1.2 * EQUATOR)) assert.deepEqual(color, WHITE);
});

test("vessels cross the white as thin lines and keep off the iris", (): void => {
  const size: number = 512;
  const scale: number = 0.009;
  const vessels: Uint8Array = growHumanVessels(size, scale);
  let marked: number = 0;
  let whole: number = 0;
  for (let y: number = 0; y < size; ++y)
    for (let x: number = 0; x < size; ++x) {
      const away: number = scale * Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2);
      const fine: number = vessels[2 * (y * size + x)]!;
      if (away < 0.95) assert.equal(fine, 0);
      if (away < 1.4 || away > 1.9) continue;
      ++whole;
      if (fine > 60) ++marked;
    }
  assert.ok(marked / whole > 0.005 && marked / whole < 0.3, `${marked / whole}`);
});
