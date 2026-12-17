import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createWaterPoloGoalArchetype } from "./createWaterPoloGoalArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

/** World Aquatics Competition Regulations, Part Six Appendix 4 §20.4.2: the goal 3 m wide inside, its crossbar's underside 0.90 m above the water, posts and bar 0.075 m square. */
const WIDTH: number = 3;
const HEIGHT: number = 0.9;
const BAR: number = 0.075;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("createWaterPoloGoalArchetype", (): void => {
  test("leaves the mouth 3 m between the posts and 0.90 m from the water to the bar", (): void => {
    const goal = requireArchetypeFixture(createWaterPoloGoalArchetype({}, 1));
    near(archetypeExtent(goal, "x", ["post-left"]).low - archetypeExtent(goal, "x", ["post-right"]).high, WIDTH, "clear width");
    near(archetypeExtent(goal, "y", ["crossbar"]).low, HEIGHT, "clear height");
    near(archetypeExtent(goal, "y", ["crossbar"]).size, BAR, "bar section");
    const mouth = goal.affordance("mouth");
    assert.equal(mouth.kind, "aperture");
    assert.equal(mouth.width, WIDTH);
    assert.equal(mouth.height, HEIGHT);
  });

  test("keeps the frame's front on the goal line and the pocket behind it", (): void => {
    const goal = requireArchetypeFixture(createWaterPoloGoalArchetype({}, 1));
    near(archetypeExtent(goal, "z", ["post-left", "post-right", "crossbar"]).high, 0, "front on the line");
    const pocket = archetypeExtent(goal, "z", ["rear-stay-left"]);
    assert(pocket.high < -0.3, `pocket ${pocket.high} beyond the 0.30 m minimum`);
  });

  test("spans the mouth's width with the top cords, from the bar back to the pocket's rear", (): void => {
    const goal = requireArchetypeFixture(createWaterPoloGoalArchetype({ depth: 0.55 }, 1));
    const tops: string[] = Array.from({ length: 24 }, (_, i) => `net-top-${i}`);
    // A sloped cord's end discs reach at most its 3 mm radius past its axis.
    near(archetypeExtent(goal, "x", tops).size - 0.006, WIDTH, "net width");
    const z = archetypeExtent(goal, "z", tops);
    assert(z.low <= -0.55 + 0.003 && z.low >= -0.55 - 0.003, `pocket rear: ${z.low}`);
    assert(z.high >= -BAR - 0.003 && z.high <= -BAR + 0.003, `behind the bar: ${z.high}`);
  });

  test("hangs the rear wall from the water up and closes both sides from the mouth's height", (): void => {
    const goal = requireArchetypeFixture(createWaterPoloGoalArchetype({}, 1));
    near(archetypeExtent(goal, "y", ["net-back-0"]).low, 0, "rear from the water");
    const side: number = archetypeExtent(goal, "y", ["net-left-8"]).high;
    assert(side >= HEIGHT && side <= HEIGHT + 0.003, `side to the mouth's height: ${side}`);
    near(archetypeExtent(goal, "x", ["net-left-1"]).low + 0.003, WIDTH / 2, "left side on the post line");
    near(archetypeExtent(goal, "x", ["net-right-1"]).high - 0.003, -WIDTH / 2, "right side on the post line");
  });

  test("floats each post on a float beside it", (): void => {
    const goal = requireArchetypeFixture(createWaterPoloGoalArchetype({}, 1));
    for (const side of ["left", "right"]) {
      const float = archetypeExtent(goal, "y", [`float-${side}`]);
      assert(float.low < 0 && float.high > 0, `${side} float spans the water line`);
    }
  });
});
