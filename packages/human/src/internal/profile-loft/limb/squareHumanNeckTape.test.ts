import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** A round column whose axis leans forward by an angle in degrees, and the tape through a point of its front. */
function tapeOf(degrees: number, radius: number): number {
  const lean: number = degrees * Math.PI / 180;
  const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(lean), AutoMovieGeometryMath.sin(lean)];
  // Its sections are level, as those of a neck that stands on other bones, and so they are ellipses.
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const angle: number = turn * Math.PI / 180;
    return [radius * AutoMovieGeometryMath.cos(angle), 100 * place, 100 * place * s / c + radius / c * AutoMovieGeometryMath.sin(angle)];
  };
  return squareHumanNeckTape((normal) => tapeHumanPlane({ at }, { point: [0, 0, radius / c], normal }, 0.2, 0.08));
}

test("the girth of a neck is taken square to it, however it leans over the bones", (): void => {
  for (const lean of [0, 10, 18, 25, 32, 40]) {
    const girth: number = tapeOf(lean, 50);
    // Own: a quarter of a millimetre on 314, which is half of what a tailor's tape tells.
    assert.ok(Math.abs(girth - 100 * Math.PI) < 0.25, `${girth} at ${lean} degrees`);
  }
});

test("the neck tape stops at the hollow before the skull", (): void => {
  for (const limit of [0, 4, 16, 33]) {
    const girth: number = squareHumanNeckTape(([, y, z]) => {
      const degrees: number = AutoMovieGeometryMath.atan2(z, y) * 180 / Math.PI;
      assert.ok(degrees >= 0 && degrees <= limit + 1e-8);
      return 350 - degrees;
    }, limit);
    assert.ok(Math.abs(girth - (350 - limit)) < 1e-8);
  }
});
