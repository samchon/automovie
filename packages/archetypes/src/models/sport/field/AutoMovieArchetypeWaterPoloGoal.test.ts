import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeWaterPoloGoal } from "./AutoMovieArchetypeWaterPoloGoal";

/**
 * World Aquatics Competition Regulations, Part Six Appendix 4, 20.4.2: the
 * goal 3 m wide inside, its crossbar's underside 0.90 m above the water, posts
 * and bar 0.075 m square, the net at least 0.30 m deep behind the goal line.
 */
const WIDTH: number = 3;
const HEIGHT: number = 0.9;
const BAR: number = 0.075;
const POCKET: number = 0.3;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypeWaterPoloGoal", (): void => {
  test("frames the 3 m by 0.90 m mouth with 0.075 m posts and bar, the mouth's aperture at that size", (): void => {
    const goal = requireArchetypeFixture(AutoMovieArchetypeWaterPoloGoal.create({}, 1));
    near(archetypeExtent(goal, "y", ["crossbar"]).size, BAR, "bar height");
    near(archetypeExtent(goal, "z", ["crossbar"]).size, BAR, "bar depth");
    for (const side of ["post-left", "post-right"]) {
      near(archetypeExtent(goal, "x", [side]).size, BAR, `${side} width`);
      near(archetypeExtent(goal, "z", [side]).size, BAR, `${side} depth`);
    }
    const mouth = goal.affordance("mouth");
    assert.equal(mouth.kind, "aperture");
    near(mouth.width!, WIDTH, "aperture width");
    near(mouth.height!, HEIGHT, "aperture height");
  });

  test("keeps the frame's front on the goal line and the pocket at least 0.30 m behind it", (): void => {
    const goal = requireArchetypeFixture(AutoMovieArchetypeWaterPoloGoal.create({}, 1));
    near(archetypeExtent(goal, "z", ["post-left", "post-right", "crossbar"]).high, 0, "front on the line");
    const pocket: number = archetypeExtent(goal, "z", ["rear-stay-left", "rear-stay-right"]).low;
    assert.ok(pocket <= -POCKET, `pocket ${pocket} reaches the 0.30 m minimum`);
  });

  test("floats each post on a float through the water line", (): void => {
    const goal = requireArchetypeFixture(AutoMovieArchetypeWaterPoloGoal.create({}, 1));
    for (const side of ["left", "right"]) {
      const float = archetypeExtent(goal, "y", [`float-${side}`]);
      assert.ok(float.low < 0 && float.high > 0, `${side} float spans the water line`);
    }
  });
});
