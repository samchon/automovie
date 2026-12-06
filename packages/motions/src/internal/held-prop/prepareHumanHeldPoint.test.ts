import type { IAutoMovieMotionHumanHeld } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanHeldPoint } from "./prepareHumanHeldPoint";

const HELD: IAutoMovieMotionHumanHeld.IHeld = {
  prop: "probe",
  side: "right",
  frame: {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  },
  affordances: [
    {
      id: "tip",
      kind: "surface",
      extent: null,
      frame: {
        translation: { x: 0.25, y: 0.5, z: 0.75 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ],
};

test("places the contact and turns its normal into the grip frame", () => {
  const read = prepareHumanHeldPoint(HELD);
  const { point, direction } = read("tip");
  // The prop half-turn flips X and Y; the two half-turns cancel for the normal.
  assert.deepEqual(point, { x: 0.75, y: 1.5, z: 3.75 });
  assert.ok(direction.x === 0 && direction.y === 1 && direction.z === 0);
});

test("refuses an absent contact and lists the available contact names", () => {
  assert.throws(
    () => prepareHumanHeldPoint(HELD)("missing"),
    (error: unknown): boolean => {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) return false;
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "point");
      assert.equal(error.value, "probe.missing");
      assert.deepEqual(error.feasible, {
        kind: "alternatives",
        values: ["tip"],
      });
      return true;
    },
  );
});
