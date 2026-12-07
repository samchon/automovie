import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineLoftFrame } from "../index";
import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";


test("AutoMovieEngineLoftFrame places a horizontal frame at the station with an upward normal", () => {
  const frame: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftFrame.horizontal(5);
  assert.deepEqual(frame, {
    origin: [0, 5, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  });
  assert.deepEqual(AutoMovieEngineLoftFrame.normal(frame), [0, 1, 0]);
});
