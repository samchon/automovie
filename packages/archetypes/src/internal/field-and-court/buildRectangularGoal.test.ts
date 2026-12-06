import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeFieldGoal } from "../../sport/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { buildRectangularGoal } from "./buildRectangularGoal";

/** IFAB Law 1: 7.32 m between the posts' inner edges, the bar's underside 2.44 m up, posts and bar at most 12 cm. */
const D = { width: 7.32, height: 2.44, bar: 0.12 };

function goal(round: boolean) {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeFieldGoal.Affordance, AutoMovieArchetypeGoal.Dimension>({
    material: "steel",
    name: "goal",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension>("goal", GOAL_BUILD_UNITS, undefined),
  });
  buildRectangularGoal(builder, D, round);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("buildRectangularGoal", (): void => {
  test("leaves the mouth its width between the posts and its height under the bar, square or round", (): void => {
    for (const round of [false, true]) {
      const model = goal(round);
      near(archetypeExtent(model, "x", ["post-left"]).low - archetypeExtent(model, "x", ["post-right"]).high, D.width, `${round} clear width`);
      near(archetypeExtent(model, "y", ["crossbar"]).low, D.height, `${round} clear height`);
      near(archetypeExtent(model, "y", ["post-left"]).low, 0, `${round} post on the ground`);
      const mouth = model.affordance("mouth");
      assert.equal(mouth.width, D.width);
      assert.equal(mouth.height, D.height);
    }
  });

  test("grips the crossbar along its whole span on its axis", (): void => {
    const crossbar = goal(false).affordance("crossbar");
    assert.deepEqual(crossbar.frame.translation, { x: 0, y: D.height + D.bar / 2, z: 0 });
    assert.equal(crossbar.length, D.width + 2 * D.bar);
    assert.equal(crossbar.aperture, D.bar);
    assert.equal(crossbar.symmetry, "half");
    assert.equal(goal(true).affordance("crossbar").symmetry, "round");
  });

  test("puts a post grip on each post's axis", (): void => {
    const model = goal(false);
    near(model.affordance("leftPost").frame.translation.x, D.width / 2 + D.bar / 2, "left post");
    near(model.affordance("rightPost").frame.translation.x, -(D.width / 2 + D.bar / 2), "right post");
  });
});
