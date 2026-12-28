import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { raiseHumanBust } from "../../profile-loft/limb/raiseHumanBust";
import { roundHumanSection } from "../../profile-loft/limb/roundHumanSection";
import { readHumanBustPointWidth } from "./readHumanBustPointWidth";

/** Half the breadth and half the depth of the ribs, and how far the breasts stand out of them, in millimetres. */
const [ACROSS, AHEAD, OUT]: readonly [number, number, number] = [136, 95, 45];

test.each([-0.02, 0, 0.02, 0.05, 0.1])("the width between breasts is the same on ribs with corners of %s", (square): void => {
  const round: ReturnType<typeof roundHumanSection> = roundHumanSection(square);
  for (const direction of [40, 46, 52]) {
    const radius = (degrees: number): number => {
      const turn: number = degrees * Math.PI / 180;
      return raiseHumanBust(round(AutoMovieGeometryMath.cos(turn) / ACROSS, AutoMovieGeometryMath.sin(turn) / AHEAD),
        { place: 2, half: 34.5, fold: 0.24, upper: 0.48, height: OUT, direction }, degrees, 0);
    };
    const points: IAutoMovieVector3[] = Array.from({ length: 180 }, (_, i) => {
      const turn: number = 2 * i * Math.PI / 180;
      const reach: number = radius(2 * i);
      return { x: reach * AutoMovieGeometryMath.cos(turn), y: 0, z: reach * AutoMovieGeometryMath.sin(turn) };
    });
    const chords: [number, number][] = points.map((_, i) => [i, (i + 1) % points.length]);
    const width: number | string = readHumanBustPointWidth({ points, chords }, "female", "none");
    // The foremost skin of one side, found a hundredth of a degree apart.
    const [drawn]: readonly [number, number] = Array.from({ length: 9_000 }, (_, i): [number, number] => {
      const turn: number = i / 100 * Math.PI / 180;
      const reach: number = radius(i / 100);
      return [2 * reach * AutoMovieGeometryMath.cos(turn), reach * AutoMovieGeometryMath.sin(turn)];
    }).reduce((far, one) => (one[1] > far[1] ? one : far));
    assert.ok(typeof width === "number" && Math.abs(width - drawn) < 1, `${width} for ${drawn} at ${direction} degrees and ${square}`);
  }
});

test("a chest whose skin stands nowhere before the median has no bust points", (): void => {
  const points: IAutoMovieVector3[] = Array.from({ length: 180 }, (_, i) => {
    const turn: number = 2 * i * Math.PI / 180;
    return { x: ACROSS * AutoMovieGeometryMath.cos(turn), y: 0, z: AHEAD * AutoMovieGeometryMath.sin(turn) };
  });
  const chords: [number, number][] = points.map((_, i) => [i, (i + 1) % points.length]);
  assert.equal(readHumanBustPointWidth({ points, chords }, "female", "none"), "none");
});

test("ignores a rib wall behind a laterally overhanging breast", (): void => {
  // Construct a symmetric closed contour whose breast overhangs laterally past the rib wall
  // while the rib wall behind the apex still lies ahead of the median (z > 0) within NEAR of the apex x.
  const rightHalf: readonly (readonly [number, number])[] = [
    [0, 0],
    [40, 22], [75, 42], [90, 52], [94, 54.4], [97, 55.6], [98.5, 56], [100, 55.6], [103, 54.4], [107, 52],
    [118, 44], [122, 34], [114, 22],
    // Fold back along the rib wall behind the breast (x in [90, 108] with z > 0).
    [106, 12], [100, 10], [95, 8], [91, 6], [110, -20], [80, -80], [0, -95],
  ];
  const leftHalf: (readonly [number, number])[] = rightHalf.slice(1, -1).reverse().map(([x, z]) => [-x, z]);
  const points: IAutoMovieVector3[] = [...rightHalf, ...leftHalf].map(([x, z]) => ({ x, y: 0, z }));
  const chords: [number, number][] = points.map((_, i) => [i, (i + 1) % points.length]);
  const width: number | string = readHumanBustPointWidth({ points, chords }, "female", "none");
  // The foremost apex is at x = +-98.5 mm -> width = 197.0 mm (before fix, rib-wall points pulled it ~10+ mm off).
  assert.ok(typeof width === "number" && Math.abs(width - 197) < 1, `${width}`);
});
