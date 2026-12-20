import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeAxillaryCrutch } from "./AutoMovieArchetypeAxillaryCrutch";

const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("AutoMovieArchetypeAxillaryCrutch", (): void => {
  test("tops the crutch with its pad at the length and sets the handgrip's axis at its independent measured height", (): void => {
    for (const length of [45 * INCH, 61 * INCH]) {
      const crutch = prepareStationery(AutoMovieArchetypeAxillaryCrutch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeAxillaryCrutch.test.ts", line: 15, column: 40 }, ...MOBILITY_INPUTS.AxillaryCrutch, length }, 1));
      const y = archetypeExtent(crutch.reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} from the floor to the length`);
      assert.ok(Math.abs(stationerySite(crutch.model, "pad").frame.translation.y - length) <= 1e-12, `${length} pad`);
      assert.ok(Math.abs(archetypeExtent(crutch.reader, "y", ["pad"]).high - length) <= 1e-12, `${length} the pad on top`);
      const grip: number = stationerySite(crutch.model, "grip").frame.translation.y;
      assert.ok(Math.abs(grip - MOBILITY_INPUTS.AxillaryCrutch.gripHeight) <= 1e-12, `${length} grip`);
      const bar = archetypeExtent(crutch.reader, "y", ["handgrip"]);
      assert.ok(archetypeExtent(crutch.reader, "y", ["shaft"]).high < bar.low);
      const front = archetypeExtent(crutch.reader, "z", ["frontRail"]);
      const back = archetypeExtent(crutch.reader, "z", ["backRail"]);
      assert.ok(Math.abs(front.low - back.high - MOBILITY_INPUTS.AxillaryCrutch.gripLength) <= 1e-12);
      assert.ok(Math.abs((bar.low + bar.high) / 2 - grip) <= 1e-12, `${length} on the handgrip's axis`);
    }
  });

  test("grips the handgrip across the shaft's diameter and stands the tip on the floor", (): void => {
    const crutch = prepareStationery(AutoMovieArchetypeAxillaryCrutch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeAxillaryCrutch.test.ts", line: 32, column: 38 }, ...MOBILITY_INPUTS.AxillaryCrutch }, 3));
    const aperture: number | undefined = stationerySite(crutch.model, "grip").aperture;
    assert.ok(aperture !== undefined && Math.abs(aperture - archetypeExtent(crutch.reader, "x", ["shaft"]).size) <= 1e-12);
    assert.equal(stationerySite(crutch.model, "tip").frame.translation.y, 0);
  });
});
