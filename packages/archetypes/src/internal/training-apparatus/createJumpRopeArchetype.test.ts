import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../test/archetypes/archetypeModelSweep";
import { createJumpRopeArchetype } from "./createJumpRopeArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const INCH: number = 0.0254;
/** Rogue SR-1 bearing speed ropes: cables of 120 in and 11 ft, handles of 5.25, 6.75 and 7.5 in, a 7/8 in grip. */
const CABLES: readonly number[] = [120 * INCH, 132 * INCH];
const HANDLES: readonly number[] = [5.25 * INCH, 6.75 * INCH, 7.5 * INCH];
const GRIP: number = 0.875 * INCH;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createJumpRopeArchetype", (): void => {
  test("picks each Rogue cable and handle as read, never one between them", (): void => {
    type Sample = NonNullable<ReturnType<typeof createJumpRopeArchetype>["value"]>;
    assert.deepEqual(
      archetypeModelSweep.measure([
        { name: "cable", models: CABLES.map((length: number): number[] => [length]), source: "Rogue SR-1", measure: (sample: Sample): number[] => [archetypeExtent(sample, "x", ["cord"]).size] },
        { name: "handle", models: HANDLES.map((length: number): number[] => [length]), source: "Rogue SR-1", measure: (sample: Sample): number[] => [archetypeExtent(sample, "x", ["leftHandle"]).size] },
      ], (seed: number): Sample => requireArchetypeFixture(createJumpRopeArchetype({}, seed))),
      [],
    );
  });

  test("lays the cord between the handles, mirrored about the origin on the floor", (): void => {
    const rope = requireArchetypeFixture(createJumpRopeArchetype({ cable: "10ft", handle: "SR-1" }, 1));
    near(archetypeExtent(rope, "x", ["cord"]).high, 60 * INCH, "cord to the left handle");
    near(archetypeExtent(rope, "x", ["leftHandle"]).low, 60 * INCH, "left handle from the cord");
    near(archetypeExtent(rope, "x", ["rightHandle"]).high, -60 * INCH, "right handle from the cord");
    near(archetypeExtent(rope, "x").size, 120 * INCH + 2 * 6.75 * INCH, "end to end");
    near(archetypeExtent(rope, "y").low, 0, "on the floor");
    near(archetypeExtent(rope, "y", ["leftHandle"]).size, GRIP, "7/8 in grip");
    assert.equal(rope.name, "skipping rope SR-1, 10ft cable");
  });

  test("holds each handle by a power grip at its middle", (): void => {
    const rope = requireArchetypeFixture(createJumpRopeArchetype({ cable: "11ft", handle: "SR-1L" }, 2));
    for (const [id, sign] of [["leftGrip", 1], ["rightGrip", -1]] satisfies ["leftGrip" | "rightGrip", number][]) {
      const grip = rope.affordance(id);
      near(grip.frame.translation.x, sign * (66 * INCH + 3.75 * INCH), `${id} at its handle's middle`);
      assert.equal(grip.grip, "power");
      assert(grip.length !== undefined, `${id} length`);
      near(grip.length, 7.5 * INCH, `${id} length`);
    }
  });

  // A half-turn reflects the crown through the handle axle.
  test("turns the cable's crown through the handle axle by half a revolution, the grips fixed", (): void => {
    const rope = requireArchetypeFixture(createJumpRopeArchetype({ swing: { separation: 0.48, reach: 0.93 } }));
    const turned = requireArchetypeFixture(rope.articulate({ ropeTurn: 180 }));
    const crown = rope.affordance("cordTop").frame.translation;
    const inverted = turned.affordance("cordTop").frame.translation;
    assert.ok(Math.hypot(inverted.x - crown.x, inverted.y + crown.y, inverted.z - crown.z) < 1e-9);
    assert.deepEqual(rope.affordance("leftGrip").frame, turned.affordance("leftGrip").frame);
  });

  // A 3 m reach between hands 0.5 m apart needs more cord than the 10 ft cable.
  test("refuses a swing whose loop is longer than its cable", (): void => {
    const oversize = createJumpRopeArchetype({ cable: "10ft", swing: { separation: 0.5, reach: 3 } });
    assert.equal(oversize.success, false);
    if (!oversize.success) {
      assert.equal(oversize.value, null);
      assert.equal(oversize.errors[0]?.axis, "swing");
      assert.equal(oversize.errors[0]?.path, "$input.swing");
    }
  });
});
