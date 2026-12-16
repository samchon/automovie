import type { AutoMovieMotionLoop } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";

test("only the inward limit survives clipping at a repeated seam", (): void => {
  const bound: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackSeconds> =
    AutoMovieCoreMotionSampling.preparePlaybackSeconds({
      source: { start: 2, end: 4 }, placement: { offset: 1, scale: 2 },
      parent: { start: 9, end: 17 }, loop: "repeat",
    });
  assert.ok(bound.success);
  assert.deepEqual([8, 9, 10, 13, 16, 17, 18].map(bound.value), [2, 2, 2.5, 2, 3.5, 4, 4]);
});

test("the numeric reader preserves admission, seam ownership and reverse point windows", (): void => {
  const loops: readonly AutoMovieMotionLoop[] = ["none", "repeat", "mirror"];
  for (const loop of loops)
    for (const scale of [-2, 0, 2])
      for (const pointSide of ["before", "after"] as const)
        for (const end of [5, 9, 17]) {
          const props: AutoMovieCoreMotionSampling.IPlaybackTime = {
            source: { start: 2, end: 4 }, placement: { offset: 1, scale },
            parent: { start: 9, end }, loop, pointSide,
          };
          const scalar: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackSeconds> =
            AutoMovieCoreMotionSampling.preparePlaybackSeconds(props);
          const full: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackTime> =
            AutoMovieCoreMotionSampling.preparePlaybackTime(props);
          if (!scalar.success || !full.success) {
            assert.deepEqual(scalar, full);
            continue;
          }
          const read: ReturnType<typeof full.value> = full.value("after");
          for (const t of [8, 9, 10, 13 - 8 * Number.EPSILON, 13, 13 + 8 * Number.EPSILON, 16, 17, 18])
            assert.equal(scalar.value(t), read(t).time);
        }
});
