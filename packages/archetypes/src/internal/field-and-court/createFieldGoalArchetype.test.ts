import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createFieldGoalArchetype } from "./createFieldGoalArchetype";

/** IFAB Law 1: 7.32 m between the posts' inner edges, the bar's underside 2.44 m up, posts and bar at most 12 cm. */
const D = { width: 7.32, height: 2.44, bar: 0.12 };
/** IIHF: 1.83 m between round posts, the bar's underside 1.22 m up. */
const ROUND = { width: 1.83, height: 1.22, bar: 0.05 };

function goal(round: boolean) {
  return requireArchetypeFixture(
    createFieldGoalArchetype(round ? { ...ROUND, kind: "iceHockeyGoal" } : { ...D, kind: "footballGoal" }, 1),
  );
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createFieldGoalArchetype", (): void => {
  test("leaves the mouth its width between the posts and its height under the bar, square or round", (): void => {
    for (const round of [false, true]) {
      const model = goal(round);
      const size = round ? ROUND : D;
      near(archetypeExtent(model, "x", ["post-left"]).low - archetypeExtent(model, "x", ["post-right"]).high, size.width, `${round} clear width`);
      near(archetypeExtent(model, "y", ["crossbar"]).low, size.height, `${round} clear height`);
      near(archetypeExtent(model, "y", ["post-left"]).low, 0, `${round} post on the ground`);
      const mouth = model.affordance("mouth");
      assert.equal(mouth.width, size.width);
      assert.equal(mouth.height, size.height);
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
