import { AutoMovieMotionQuadrupedGait } from "@automovie/motions";
import { expect, test } from "vitest";

import { GALLERY_GAITS } from "../data/GALLERY_GAITS";
import { slowestPace } from "./slowestPace";

test("reads the slowest speed of a table at the animal's height", () => {
  const { equine, dog } = GALLERY_GAITS;
  expect(slowestPace(equine)).toBe(1);
  expect(slowestPace(equine, 4 * equine.reference)).toBe(2);
  expect(slowestPace(dog, 4 * dog.reference)).toBe(AutoMovieMotionQuadrupedGait.WALK.dog[0]!.speed);
});
