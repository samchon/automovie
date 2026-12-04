import { AutoMovieEngineVector3 as Vector } from "@automovie/engine";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieArchetypeFrame as Frame,
  AutoMovieArchetypeStageFootwear as Footwear,
} from "../index";

test("the heel counter presents a fixed pinch with both hands' fingers facing the heel", (): void => {
  const tolerance = 1e-9;
  for (const kind of ["shoe", "sock"] as const) {
    const footwear = Footwear.create({
      kind,
      width: 0.123,
      length: 0.34,
      height: 0.045,
    });
    const shapes = footwear.shapes();
    const heel = shapes.find(({ id }) => id === "heel");
    const toe = shapes.find(({ id }) => id === "toe");
    assert.ok(heel && toe);
    const backward = Vector.normalize(
      Vector.subtract(heel.transform.position, toe.transform.position),
    );

    for (const [id, wallId, side] of [
      ["heelLeft", "left-upper", 1],
      ["heelRight", "right-upper", -1],
    ] as const) {
      const grip = footwear.affordance(id);
      const wall = shapes.find(({ id: shapeId }) => shapeId === wallId);
      assert.ok(wall?.kind === "box");
      assert.equal(grip.grip, "precision");
      assert.equal(grip.symmetry, undefined);
      assert.equal(grip.aperture, 2 * wall.halfExtents.x);
      assert.ok(
        Math.abs(grip.frame.translation.x - wall.transform.position.x) <=
          tolerance,
      );

      const outward = Frame.axis(grip.frame, "y");
      const wrap = Frame.axis(grip.frame, "x");
      const across = Frame.axis(grip.frame, "z");
      assert.ok(Vector.distance(outward, { x: side, y: 0, z: 0 }) <= tolerance);
      assert.ok(
        Vector.distance(Vector.cross(wrap, outward), across) <= tolerance,
      );

      // The grip's marked direction is toward the thumb. Native fingers point
      // along opposite sides of the inward-palm and thumb plane for each hand.
      const fingers = Vector.scale(
        Vector.cross(Vector.scale(outward, -1), wrap),
        -side,
      );
      assert.ok(Vector.distance(fingers, backward) <= tolerance, id);
    }
  }
});
