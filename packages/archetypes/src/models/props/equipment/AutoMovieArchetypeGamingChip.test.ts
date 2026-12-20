import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeGamingChip } from "./AutoMovieArchetypeGamingChip";

/** "The chips used in United States casinos typically weigh about 10 grams" (English Wikipedia, Casino token). */
const MASS: number = 0.01;

describe("AutoMovieArchetypeGamingChip", (): void => {
  test("lays the 10 g chip its stated thickness on Y zero, pinched across its stated diameter, chips stacking face to face", (): void => {
    const { reader, model: chip } = prepareStationery(AutoMovieArchetypeGamingChip.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeGamingChip.test.ts", line: 14, column: 55 }, ...TABLETOP_INPUTS.chip }));
    const { diameter, thickness } = chip.dimensions;
    assert.ok(diameter !== undefined && thickness !== undefined);
    assert.equal(chip.properties?.mass, MASS);
    const y = archetypeExtent(reader, "y");
    assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - thickness) <= 1e-12, "its thickness on Y zero");
    for (const axis of ["x", "z"] satisfies ("x" | "z")[]) {
      const extent = archetypeExtent(reader, axis);
      assert.ok(Math.abs(extent.size - diameter) <= 1e-12 && Math.abs(extent.low + extent.high) <= 1e-12, `${axis} centred across its diameter`);
    }
    assert.ok(Math.abs((stationerySite(chip, "grip").aperture ?? 0) - diameter) <= 1e-12, "pinched across its diameter");
    assert.ok(Math.abs(stationerySite(chip, "top").frame.translation.y - y.high) <= 1e-12, "chips stack face to face");
  });
});
