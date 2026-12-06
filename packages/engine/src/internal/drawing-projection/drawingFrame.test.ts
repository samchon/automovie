import type { IAutoMovieDrawingFrame, IAutoMovieVector3 } from "@automovie/interface";

import { canonicalDrawingView } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingView";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingFrame } from "./drawingFrame";

const near = (actual: IAutoMovieVector3, x: number, y: number, z: number): boolean =>
  Math.abs(actual.x - x) < 1e-12 && Math.abs(actual.y - y) < 1e-12 && Math.abs(actual.z - z) < 1e-12;

void test("frames a downward plan: normal against the view, right = up x normal, up = normal x right", (): void => {
  const frame: IAutoMovieDrawingFrame = drawingFrame(canonicalDrawingView());
  assert.deepEqual(frame.origin, { x: 0, y: 1.2, z: 0 });
  assert.ok(near(frame.normal, 0, 1, 0));
  assert.ok(near(frame.right, 1, 0, 0));
  assert.ok(near(frame.up, 0, 0, -1));
});

void test("mirrors right on a reflected ceiling plan", (): void => {
  const frame: IAutoMovieDrawingFrame = drawingFrame(
    canonicalDrawingView({ projection: "reflected-ceiling-plan", direction: { x: 0, y: 1, z: 0 }, up: { x: 0, y: 0, z: -1 } }),
  );
  assert.ok(near(frame.normal, 0, -1, 0));
  assert.ok(near(frame.right, 1, 0, 0));
});

void test("refuses a zero direction or up, a non-positive scale and an up along the direction", (): void => {
  assert.throws(() => drawingFrame(canonicalDrawingView({ direction: { x: 0, y: 0, z: 0 } })), /drawing view "plan-ground" direction must be non-zero/);
  assert.throws(() => drawingFrame(canonicalDrawingView({ up: { x: 0, y: 0, z: 0 } })), /drawing view "plan-ground" up must be non-zero/);
  assert.throws(() => drawingFrame(canonicalDrawingView({ scale: 0 })), /drawing view "plan-ground" scale must be > 0, but was 0/);
  assert.throws(
    () => drawingFrame(canonicalDrawingView({ up: { x: 0, y: 2, z: 0 } })),
    /drawing view "plan-ground" up must not be parallel to its direction/,
  );
});
