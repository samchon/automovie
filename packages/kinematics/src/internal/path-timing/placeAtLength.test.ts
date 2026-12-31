import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { placeAtLength } from "./placeAtLength";

test("a number at which Newton steps only crawl is halved down to its place", (): void => {
  // The number p(u) = 1e-23 u + u^3 is almost flat at 0. The first Newton step leaves the
  // part, and from its middle the steps shrink only by a third each, far past their cap.
  const root = 1e-7;
  const length = root * root * root + 1e-23 * root;
  const track: ITimingTrack = {
    index: 0,
    along: false,
    knots: Float64Array.of(0, 1),
    cubics: Float64Array.of(0, 1e-23, 0, 1),
    squares: new Float64Array(0),
    speed: 1,
    gain: 1,
    braking: 1,
    jerk: Infinity,
  };
  const [place, piece] = placeAtLength(track, { places: [0, 1], lengths: [0, 1], pieces: [0] }, length);
  assert.equal(piece, 0);
  assert.ok(Math.abs(place - root) <= 1e-12, `place ${place}`);
});
