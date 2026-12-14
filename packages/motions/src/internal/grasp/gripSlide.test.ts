import type {
  IAutoMovieMotionContactFreedomCylinder,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { gripSlide } from "./gripSlide";

test("re-expresses the two usable ends when the hand or site reverses the bar", (): void => {
  const freedom: IAutoMovieMotionContactFreedomCylinder = {
    type: "cylinder",
    axis: { x: 1, y: 0, z: 0 },
    slide: { back: 0.25, ahead: 0.5 },
  };
  const site: IAutoMovieRigidTransform = {
    position: { x: 0, y: 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const reversed: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 1, z: 0, w: 0 };
  for (const [hand, rotation, back, ahead] of [
    [site.rotation, site.rotation, 0.375, 0.375],
    [reversed, site.rotation, 0.125, 0.625],
    [site.rotation, reversed, 0.125, 0.625],
    [reversed, reversed, 0.375, 0.375],
  ] as const) {
    const moved: ReturnType<typeof gripSlide> = gripSlide(freedom, 0.125, hand, { ...site, rotation });
    assert.ok(moved?.type === "cylinder");
    assert.deepEqual(moved.slide, { back, ahead });
  }
  const end: ReturnType<typeof gripSlide> = gripSlide(freedom, 0.5, site.rotation, site);
  assert.ok(end?.type === "cylinder");
  assert.deepEqual(end.slide, { back: 0.75, ahead: 0 });
  assert.deepEqual(freedom.slide, { back: 0.25, ahead: 0.5 });
});
