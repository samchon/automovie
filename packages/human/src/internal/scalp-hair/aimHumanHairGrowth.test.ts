import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { aimHumanHairGrowth } from "./aimHumanHairGrowth";

type ICranium = Parameters<typeof aimHumanHairGrowth>[0];

/** Crown whorl, 19 degrees behind the vertex. */
const TILT: number = 19 * Math.PI / 180;
const WHORL: AutoMovieVector3Tuple = [-Math.sin(TILT), Math.cos(TILT), 0];

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Root and normal of an ellipsoid at a unit place. */
function root(cranium: ICranium, place: AutoMovieVector3Tuple): readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const { centre, depth, height, breadth }: ICranium = cranium;
  const normal: AutoMovieVector3Tuple = [place[0] / depth, place[1] / height, place[2] / breadth];
  const length: number = Math.hypot(...normal);
  return [
    [centre[0] + depth * place[0], centre[1] + height * place[1], centre[2] + breadth * place[2]],
    [normal[0] / length, normal[1] / length, normal[2] / length],
  ];
}

test("hair leaves the whorl along the skin everywhere, so it meets at no other point", (): void => {
  for (const [depth, height, breadth] of [[0.1, 0.1, 0.1], [0.1, 0.13, 0.08]] as const) {
    const cranium: ICranium = { centre: [0.02, 1.6, 0], depth, height, breadth };
    for (let up: number = -15; up <= 85; up += 10)
      for (let around: number = 5; around < 365; around += 10) {
        const [elevation, azimuth]: [number, number] = [up * Math.PI / 180, around * Math.PI / 180];
        const place: AutoMovieVector3Tuple = [
          Math.cos(elevation) * Math.cos(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.sin(azimuth),
        ];
        const [position, normal]: ReturnType<typeof root> = root(cranium, place);
        const growth: AutoMovieVector3Tuple = aimHumanHairGrowth(cranium, position, normal);
        assert.ok(nclose(Math.hypot(...growth), 1, 1e-12));
        assert.ok(nclose(dot(growth, normal), 0, 1e-12));
        // A tangent of the ellipsoid is one of the unit sphere after scaling.
        const ahead: AutoMovieVector3Tuple = [growth[0] / depth, growth[1] / height, growth[2] / breadth];
        assert.ok(dot(ahead, WHORL) < 0, `${up} ${around}`);
      }
  }
});

test("the whorl turns clockwise seen from above and fades away from the crown", (): void => {
  const cranium: ICranium = { centre: [0, 0, 0], depth: 0.1, height: 0.1, breadth: 0.1 };
  /** Rightward share of the growth on the midline, some degrees in front of the whorl. */
  function turn(degrees: number): number {
    const angle: number = degrees * Math.PI / 180 - TILT;
    const [position, normal]: ReturnType<typeof root> = root(cranium, [Math.sin(angle), Math.cos(angle), 0]);
    return aimHumanHairGrowth(cranium, position, normal)[2];
  }
  // Seen from above, clockwise carries hair in front of the whorl to the right.
  assert.ok(turn(3) > 0.5);
  assert.ok(turn(3) > turn(20) && turn(20) > turn(60) && turn(60) >= 0);
  assert.ok(turn(60) < 0.01);
  const [position, normal]: ReturnType<typeof root> = root(cranium, WHORL);
  const middle: AutoMovieVector3Tuple = aimHumanHairGrowth(cranium, position, normal);
  assert.ok(nclose(Math.hypot(...middle), 1, 1e-12) && nclose(dot(middle, normal), 0, 1e-12));
  assert.throws((): unknown => aimHumanHairGrowth(cranium, [0, 0, 0], [0, 1, 0]), /centre/u);
});
