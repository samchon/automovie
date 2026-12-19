import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeAxillaryCrutch } from "./AutoMovieArchetypeAxillaryCrutch";

const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("AutoMovieArchetypeAxillaryCrutch", (): void => {
  test("tops the crutch with its pad at the length and sets the handgrip's axis at its stated share of it", (): void => {
    for (const length of [45 * INCH, 61 * INCH]) {
      const crutch = requireArchetypeFixture(AutoMovieArchetypeAxillaryCrutch.create({ length }, 1));
      const y = archetypeExtent(crutch, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} from the floor to the length`);
      assert.ok(Math.abs(crutch.affordance("pad").frame.translation.y - length) <= 1e-12, `${length} pad`);
      assert.ok(Math.abs(archetypeExtent(crutch, "y", ["pad"]).high - length) <= 1e-12, `${length} the pad on top`);
      const grip: number = crutch.affordance("grip").frame.translation.y;
      assert.ok(Math.abs(grip - AutoMovieArchetypeAxillaryCrutch.GRIP * length) <= 1e-12, `${length} grip`);
      const bar = archetypeExtent(crutch, "y", ["handgrip"]);
      assert.ok(Math.abs((bar.low + bar.high) / 2 - grip) <= 1e-12, `${length} on the handgrip's axis`);
    }
  });

  test("grips the handgrip across the shaft's diameter and stands the tip on the floor", (): void => {
    const crutch = requireArchetypeFixture(AutoMovieArchetypeAxillaryCrutch.create({}, 3));
    const aperture: number | undefined = crutch.affordance("grip").aperture;
    assert.ok(aperture !== undefined && Math.abs(aperture - archetypeExtent(crutch, "x", ["shaft"]).size) <= 1e-12);
    assert.equal(crutch.affordance("tip").frame.translation.y, 0);
  });
});
