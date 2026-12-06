import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFootballFlagArchetype } from "./createFootballFlagArchetype";

/** One inch, metres. */
const INCH: number = 0.0254;
/** The IFAF Flag Football Rules' bands, inches: length, width and thickness. */
const LENGTH: readonly [number, number] = [15, 16];
const WIDTH: readonly [number, number] = [1.8, 2];
const THICKNESS: readonly [number, number] = [0.02, 0.1];

function inside(value: number, [low, high]: readonly [number, number], label: string): void {
  assert(value >= low * INCH - 1e-12 && value <= high * INCH + 1e-12, `${label}: ${value / INCH} in`);
}

describe("createFootballFlagArchetype", (): void => {
  test("cuts the strip inside the IFAF bands of length, width and thickness", (): void => {
    const flag = createFootballFlagArchetype({}, 1);
    inside(archetypeExtent(flag, "y").size, LENGTH, "length");
    inside(archetypeExtent(flag, "x").size, WIDTH, "width");
    inside(archetypeExtent(flag, "z").size, THICKNESS, "thickness");
  });

  test("hangs the strip down from its socket at the origin", (): void => {
    const flag = createFootballFlagArchetype({}, 1);
    const y = archetypeExtent(flag, "y");
    assert.equal(y.high, 0);
    assert.deepEqual(flag.affordance("socket").frame.translation, { x: 0, y: 0, z: 0 });
    assert.equal(flag.affordance("tip").frame.translation.y, y.low);
    assert.equal(flag.affordance("grip").frame.translation.y, y.low / 2);
    assert.equal(flag.affordance("grip").kind, "handle");
  });

  test("draws nothing from the seed: every seed builds the same flag", (): void => {
    assert.equal(
      JSON.stringify(createFootballFlagArchetype({}, 1).shapes()),
      JSON.stringify(createFootballFlagArchetype({}, 99).shapes()),
    );
    assert.equal(createFootballFlagArchetype({ id: "flag-l" }).id, "flag-l");
  });
});
