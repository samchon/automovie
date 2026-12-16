import assert from "node:assert/strict";

import { vclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanSegmentFrame } from "../../generation/anatomy/AutoMovieHumanSegmentFrame";

/** Convert tuple layout only. The expected vector is independently named. */
function vector([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}

test("asymmetric clinical sites retain side, units and positive yaw", (): void => {
  assert.deepEqual(AutoMovieHumanSegmentFrame.canonicalDirection([-0, -0, 0]), [0, 0, 0]);
  assert.deepEqual(AutoMovieHumanSegmentFrame.canonicalPoint([0, 0, -0]), [0, 0, 0]);
  const right: AutoMovieVector3Tuple = [70, 1520, 35];
  const left: AutoMovieVector3Tuple = [66, 1518, -29];
  // Each metre component has one rounded division. Both sites are below
  // two metres, so one binary64 step there is Number.EPSILON metres.
  assert.ok(vclose(vector(AutoMovieHumanSegmentFrame.canonicalPoint(right)),
    { x: -0.035, y: 1.52, z: 0.07 }, Number.EPSILON));
  assert.ok(vclose(vector(AutoMovieHumanSegmentFrame.canonicalPoint(left)),
    { x: 0.029, y: 1.518, z: 0.066 }, Number.EPSILON));
  const turn: ReturnType<typeof AutoMovieHumanSegmentFrame.about> =
    AutoMovieHumanSegmentFrame.about(1, Math.PI / 2);
  const anterior: AutoMovieVector3Tuple = [1, 0, 0];
  const turned: ReturnType<typeof AutoMovieHumanSegmentFrame.multiplyVector> =
    AutoMovieHumanSegmentFrame.multiplyVector(turn, anterior);
  const canonical: ReturnType<typeof AutoMovieHumanSegmentFrame.canonicalDirection> =
    AutoMovieHumanSegmentFrame.canonicalDirection(turned);
  // The unit direction can retain the rounding residue of cos(pi/2).
  assert.ok(vclose(vector(canonical), { x: 1, y: 0, z: 0 }, Number.EPSILON));
  assert.ok(vclose(
    vector(canonical),
    vector(AutoMovieHumanSegmentFrame.multiplyVector(turn, [0, 0, 1])),
    Number.EPSILON,
  ));
});
