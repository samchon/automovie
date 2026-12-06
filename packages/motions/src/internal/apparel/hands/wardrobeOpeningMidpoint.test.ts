import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { wardrobeOpeningMidpoint } from "./wardrobeOpeningMidpoint";

const TURN: number = Math.SQRT1_2;
const APERTURE: IAutoMovieAffordance = {
  id: "opening",
  kind: "aperture",
  extent: null,
  width: 0.4,
  height: 0.8,
  frame: {
    translation: { x: 2, y: 3, z: 4 },
    rotation: { x: 0, y: 0, z: TURN, w: TURN },
    scale: { x: 1, y: 1, z: 1 },
  },
};

test("places the midpoint along the aperture's local height", (): void => {
  const midpoint = wardrobeOpeningMidpoint(APERTURE);
  // A quarter turn about +Z maps the local half-height to -X.
  assert.ok(Math.abs(midpoint.position.x - 1.6) < 1e-12);
  assert.ok(Math.abs(midpoint.position.y - 3) < 1e-12);
  assert.equal(midpoint.position.z, 4);
  assert.ok(Math.abs(midpoint.rotation.z - TURN) < 1e-12);
  assert.ok(Math.abs(midpoint.rotation.w - TURN) < 1e-12);
});

test("refuses either missing or nonpositive opening dimension", (): void => {
  const { height, width, ...opening } = APERTURE;
  for (const invalid of [
    { ...opening, width },
    { ...opening, height },
    { ...opening, width, height: 0 },
    { ...opening, height, width: -0.1 },
  ]) {
    assert.throws(
      () => wardrobeOpeningMidpoint(invalid),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "opening" &&
        error.value === APERTURE.id &&
        error.feasible === null,
    );
  }
});
