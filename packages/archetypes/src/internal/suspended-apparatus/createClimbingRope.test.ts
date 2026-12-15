import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";

import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createClimbingRope } from "./createClimbingRope";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number | undefined, expected: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("createClimbingRope", (): void => {
  test("draws the anchor height and the rope's diameter across their provisional bands", (): void => {
    type Sample = NonNullable<ReturnType<typeof createClimbingRope>["value"]>;
    assert.deepEqual(
      archetypeBandSweep.measure([
        { name: "anchor", minimum: 4, maximum: 12, source: "estimate", measure: (sample: Sample): number => archetypeExtent(sample, "y").high },
        { name: "diameter", minimum: 0.03, maximum: 0.045, source: "estimate", measure: (sample: Sample): number => archetypeExtent(sample, "x").size },
      ], (seed: number): Sample => requireArchetypeFixture(createClimbingRope({}, seed))),
      [],
    );
  });

  test("hangs the rope's length down from the anchor", (): void => {
    const rope = requireArchetypeFixture(createClimbingRope({ anchor: 10, length: 6, diameter: 0.04 }, 1));
    near(archetypeExtent(rope, "y").high, 10, "anchor");
    near(archetypeExtent(rope, "y").low, 4, "free end");
    near(archetypeExtent(rope, "x").low + archetypeExtent(rope, "x").high, 0, "over the origin");
  });

  test("lays a rope longer than its anchor is high no lower than the floor", (): void => {
    const rope = requireArchetypeFixture(createClimbingRope({ anchor: 5, length: 9 }, 2));
    near(archetypeExtent(rope, "y").low, 0, "end on the floor");
    near(rope.affordance("line").length,5, "the hanging part");
  });

  test("grips the line at the rope's middle, pointing up to the anchor, with the rope's length and radius", (): void => {
    const rope = requireArchetypeFixture(createClimbingRope({ anchor: 10, length: 6, diameter: 0.04 }, 3));
    const line = rope.affordance("line");
    assert.equal(line.kind, "bar");
    assert.deepEqual(line.frame.translation, { x: 0, y: 7, z: 0 });
    const along = AutoMovieCoreQuaternion.rotateVector(line.frame.rotation, AutoMovieCoreVector3.create(1, 0, 0));
    near(along.y, 1, "+X up the rope");
    near(line.length,6, "length");
    near(line.radius,0.02, "radius");
  });
});
