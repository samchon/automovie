import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCrutch } from "./AutoMovieArchetypeCrutch";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/**
 * Walk Easy 445 adult half-cuff forearm crutch: grip to floor 29.8 to 38.0 in,
 * grip to cuff 9.0 in, grip 4.25 in long and 1.5 in across.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;
describe("AutoMovieArchetypeCrutch", (): void => {
  test("puts the 4.25 in, 1.5 in handle at the height and the cuff 9 in above it, on a tip at the floor", (): void => {
    for (const height of [29.8 * INCH, 34 * INCH, 38 * INCH]) {
      const crutch = prepareStationery(AutoMovieArchetypeCrutch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeCrutch.test.ts", line: 19, column: 40 }, ...MOBILITY_INPUTS.Crutch, height }));
      const grip = stationerySite(crutch.model, "grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs(grip.frame.translation.y - height) <= 1e-12, `${height} grip height`);
      assert.ok(Math.abs((grip.length ?? 0) - 4.25 * INCH) <= 1e-12, `${height} a 4.25 in handle`);
      assert.ok(Math.abs((grip.aperture ?? 0) - 1.5 * INCH) <= 1e-12, `${height} 1.5 in across`);
      const cuff = archetypeExtent(crutch.reader, "y", ["cuff"]);
      const middle: number = (cuff.low + cuff.high) / 2;
      assert.ok(Math.abs(middle - (height + 9 * INCH)) <= 1e-12, `${height} the cuff 9 in above`);
      const opening = stationerySite(crutch.model, "cuff");
      assert.equal(opening.kind, "circular-aperture");
      assert.ok(Math.abs(opening.frame.translation.y - middle) <= 1e-12, `${height} the opening's centre in the cuff`);
      assert.ok(opening.radius !== undefined && opening.radius > 0, `${height} a clear radius`);
      assert.ok(Math.abs(archetypeExtent(crutch.reader, "y").low) <= 1e-12, `${height} on the floor`);
      assert.equal(stationerySite(crutch.model, "tip").frame.translation.y, 0);
    }
  });

  test("closes the half cuff behind the arm and leaves it open toward the handle side", (): void => {
    const crutch = prepareStationery(AutoMovieArchetypeCrutch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeCrutch.test.ts", line: 38, column: 38 }, ...MOBILITY_INPUTS.Crutch }, 2));
    const z = archetypeExtent(crutch.reader, "z", ["cuff"]);
    const x = archetypeExtent(crutch.reader, "x", ["cuff"]);
    const post = archetypeExtent(crutch.reader, "z", ["cuffPost"]);
    assert.ok(z.low >= post.low - 1e-12, "the chords run from the post toward +Z, not behind it");
    assert.ok(Math.abs(x.low + x.high) <= 1e-12, "a half ring symmetric about the shaft");
    assert.ok(x.size > z.size, "wider than deep: half a ring");
  });

  test("reports a handle height past the 38 in envelope", (): void => {
    const high = compiler.model.compile(AutoMovieArchetypeCrutch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeCrutch.test.ts", line: 48, column: 41 }, ...MOBILITY_INPUTS.Crutch, height: 40 * INCH }));
    assert.ok(requireDrawnFaults(high).some(({ segments }) => segments.includes("height")));
  });
});
