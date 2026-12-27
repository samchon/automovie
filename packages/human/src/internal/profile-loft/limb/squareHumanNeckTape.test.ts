import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** A round column whose axis leans forward by an angle in degrees, and the tape through a point of its front. */
function tapeOf(degrees: number, radius: number): number {
  const lean: number = degrees * Math.PI / 180;
  const [c, s]: [number, number] = [Math.cos(lean), Math.sin(lean)];
  // Its sections are level, as those of a neck that stands on other bones, and so they are ellipses.
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const angle: number = turn * Math.PI / 180;
    return [radius * Math.cos(angle), 100 * place, 100 * place * s / c + radius / c * Math.sin(angle)];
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
