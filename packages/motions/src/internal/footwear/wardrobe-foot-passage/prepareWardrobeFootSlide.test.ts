import { nclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { WARDROBE_FOOT_AIR } from "../WARDROBE_FOOT_AIR";
import { prepareWardrobeFootSlide } from "./prepareWardrobeFootSlide";

const pose = (x: number, y: number = 0): IAutoMovieRigidTransform => ({
  position: { x, y, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});
const half: number = 0.02;
const box: IAutoMoviePhysicalShape = {
  id: "wall",
  material: "rigid",
  kind: "box",
  transform: pose(0),
  halfExtents: { x: half, y: half, z: half },
};
const solid = (x: number, y: number = 0): IAutoMovieMotionHumanColliders.IFramed =>
  ({ pose: pose(x, y), shapes: [box] });

test("a slide stops at the plant and preserves the hovering foot's clearance", () => {
  const width: number = 0.15;
  for (const sign of [-1, 1]) {
    const direction = { x: sign, y: 0, z: 0 };
    // The boxes first touch when their centres differ by two half widths.
    const room: number = width + WARDROBE_FOOT_AIR / 2;
    const plant = solid(sign * (room + 2 * half));
    const slide = prepareWardrobeFootSlide([box], [plant]);
    const beside = slide(pose(0), direction, width, () => []);
    assert.ok(beside);
    const span: number = beside.position.x * sign;
    assert.ok(span <= room && nclose(span, room, AutoMovieCoreFilmTolerance.REFINEMENT));
    const near = solid(sign * room, 2 * half + WARDROBE_FOOT_AIR / 2);
    assert.equal(slide(pose(0), direction, width, () => [near]), undefined);

    // Both endpoints clear this obstacle. Every slide at least a full
    // opening wide crosses it before reaching the end.
    const crossing = prepareWardrobeFootSlide([box], [solid(sign * width / 2)]);
    assert.equal(crossing(pose(0), direction, width, () => []), undefined);
  }
});
