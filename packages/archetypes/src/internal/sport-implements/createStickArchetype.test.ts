import { archetypeBandSweep } from "../../../../../test/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../test/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createStickArchetype } from "./createStickArchetype";

type Stick = ReturnType<typeof createStickArchetype>;

/** A millimetre, the tolerance for a placed contact. */
const MM: number = 1e-3;

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= MM, `${label}: ${actual}, ${expected} expected`);
}

describe("createStickArchetype", (): void => {
  test("draws the ice hockey blade's height inside IIHF Rule 10.1", (): void => {
    assert.deepEqual(
      archetypeBandSweep([
        {
          name: "ice hockey blade height",
          minimum: 0.05,
          maximum: 0.076,
          source: "IIHF Rule 10.1",
          measure: (s: number): number =>
            archetypeExtent(createStickArchetype({ kind: "iceHockey" }, s), "y", ["blade"]).size,
        },
      ]),
      [],
    );
  });

  test("builds each stick at its rule's length and section", (): void => {
    const hockey: Stick = createStickArchetype({ kind: "iceHockey" }, 3);
    near(archetypeExtent(hockey, "y").high, 1.63, "ice hockey length");
    near(archetypeExtent(hockey, "x", ["blade"]).size, 0.32, "ice hockey blade length");
    const field: Stick = createStickArchetype({ kind: "fieldHockey" }, 3);
    near(archetypeExtent(field, "y").high, 1.05, "field hockey length");
    // The shaft must pass the rules' 51 mm ring.
    for (const axis of ["x", "z"] as const)
      assert.ok(archetypeExtent(field, axis, ["shaft"]).size <= 0.051 + 1e-9, axis);
    const bat: Stick = createStickArchetype({ kind: "cricketBat" }, 3);
    near(archetypeExtent(bat, "y").high, 0.9652, "bat length");
    near(archetypeExtent(bat, "x", ["blade"]).size, 0.108, "bat width");
    near(archetypeExtent(bat, "z", ["blade"]).size, 0.067, "bat depth");
    near(archetypeExtent(bat, "y", ["handle"]).size, 0.52 * 0.9652, "bat handle");
  });

  test("grips the whole shaft at its middle and faces the striking end", (): void => {
    for (const [kind, shaft, end] of [
      ["iceHockey", "shaft", "blade"],
      ["fieldHockey", "shaft", "head"],
      ["cricketBat", "handle", "blade"],
    ] as const) {
      const stick: Stick = createStickArchetype({ kind }, 3);
      const grip = stick.affordance("grip");
      const y = archetypeExtent(stick, "y", [shaft]);
      near(grip.frame.translation.y, (y.low + y.high) / 2, `${kind} grip middle`);
      near(grip.length!, y.size, `${kind} grip length`);
      near(stick.affordance("blade").frame.translation.z, archetypeExtent(stick, "z", [end]).high, `${kind} face`);
    }
  });
});
