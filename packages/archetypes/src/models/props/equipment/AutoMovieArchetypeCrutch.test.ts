import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCrutch } from "./AutoMovieArchetypeCrutch";

/**
 * Walk Easy 445 adult half-cuff forearm crutch: grip to floor 29.8 to 38.0 in,
 * grip to cuff 9.0 in, grip 4.25 in long and 1.5 in across.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;
/** The colliders the cuff's path is drawn as, one for each of its segments. */
function cuffOf(crutch: AutoMovieArchetype<AutoMovieArchetypeCrutch.Affordance, AutoMovieArchetypeCrutch.Dimension>): string[] {
  const ids: string[] = crutch
    .shapes()
    .map((shape): string => shape.id)
    .filter((id: string): boolean => id === "cuff" || id.startsWith("cuff-"));
  assert.ok(ids.length > 0, "the cuff is drawn");
  return ids;
}

describe("AutoMovieArchetypeCrutch", (): void => {
  test("puts the 4.25 in, 1.5 in handle at the height and the cuff 9 in above it, on a tip at the floor", (): void => {
    for (const height of [29.8 * INCH, 34 * INCH, 38 * INCH]) {
      const crutch = requireArchetypeFixture(AutoMovieArchetypeCrutch.create({ height }));
      const grip = crutch.affordance("grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs(grip.frame.translation.y - height) <= 1e-12, `${height} grip height`);
      assert.ok(Math.abs((grip.length ?? 0) - 4.25 * INCH) <= 1e-12, `${height} a 4.25 in handle`);
      assert.ok(Math.abs((grip.aperture ?? 0) - 1.5 * INCH) <= 1e-12, `${height} 1.5 in across`);
      const cuff = archetypeExtent(crutch, "y", cuffOf(crutch));
      const middle: number = (cuff.low + cuff.high) / 2;
      assert.ok(Math.abs(middle - (height + 9 * INCH)) <= 1e-12, `${height} the cuff 9 in above`);
      const opening = crutch.affordance("cuff");
      assert.equal(opening.kind, "circular-aperture");
      assert.ok(Math.abs(opening.frame.translation.y - middle) <= 1e-12, `${height} the opening's centre in the cuff`);
      assert.ok(opening.radius !== undefined && opening.radius > 0, `${height} a clear radius`);
      assert.ok(Math.abs(archetypeExtent(crutch, "y").low) <= 1e-12, `${height} on the floor`);
      assert.equal(crutch.affordance("tip").frame.translation.y, 0);
    }
  });

  test("closes the half cuff behind the arm and leaves it open toward the handle side", (): void => {
    const crutch = requireArchetypeFixture(AutoMovieArchetypeCrutch.create({}, 2));
    const z = archetypeExtent(crutch, "z", cuffOf(crutch));
    const x = archetypeExtent(crutch, "x", cuffOf(crutch));
    const post = archetypeExtent(crutch, "z", ["cuffPost"]);
    assert.ok(z.low >= post.low - 1e-12, "the chords run from the post toward +Z, not behind it");
    assert.ok(Math.abs(x.low + x.high) <= 1e-12, "a half ring symmetric about the shaft");
    assert.ok(x.size > z.size, "wider than deep: half a ring");
  });

  test("refuses a handle height past the 38 in envelope", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeCrutch.create({ height: 40 * INCH }), { axis: "height" });
  });
});
