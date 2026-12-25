import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";

describe("AutoMovieArchetypeStageTrailHandspike", (): void => {
  test("shares the handspike's weight among positive part masses under its scene id", (): void => {
    const handspike = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageTrailHandspike.create({ ...LONG_TOOL_INPUTS.trailHandspike, id: "battery/handspike" }, 1))).model;
    const parts: [string, number][] = Object.entries(handspike.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - handspike.properties!.mass) <= 1e-12, `${whole} is not ${handspike.properties!.mass}`);
    assert.equal(handspike.id, "battery/handspike");
  });

  test("widens over its foot, narrows to its end and carries a stop and a ringed strap", (): void => {
    for (const params of [{}, OWN_LONG_TOOL_INPUTS.trailHandspike]) {
      const { model, reader } = prepareStationery(
        AutoMovieArchetypeStageTrailHandspike.create(params, 1),
      );
      const size = model.dimensions;
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
      same(archetypeExtent(reader, "y", ["foot"]).size, size.footLength!, "the foot");
      same(archetypeExtent(reader, "x", ["foot"]).size, size.largestDiameter!, "its widest");
      same(archetypeExtent(reader, "y").size, size.length!, "the length");
      const stop = archetypeExtent(reader, "y", ["stop"]);
      same(stop.high, size.stopHeight!, "the stop's far side");
      same(
        archetypeExtent(reader, "z", ["stop"]).high,
        0.5 * size.largestDiameter! + size.stopReach!,
        "the stop stands out",
      );
      const strap = archetypeExtent(reader, "y", ["strap"]);
      const ring = archetypeExtent(reader, "z", ["ring"]);
      assert.ok(strap.low > 0.9 * size.length! && strap.high <= size.length!, "the strap near the small end");
      assert.ok(ring.high > archetypeExtent(reader, "z", ["strap"]).high, "the ring stands off the strap");
      assert.ok(ring.low < archetypeExtent(reader, "z", ["strap"]).high, "the ring is on the strap");
      same(
        stationerySite(model, "grip").aperture!,
        0.5 * (size.largestDiameter! + size.upperDiameter!),
        "held midway",
      );
    }
  });

  test("reports a stop above the foot and a foot as long as the lever", (): void => {
    for (const [change, reason] of [
      [{ stopHeight: 0.21 }, "The stop passes through the foot."],
      [{ footLength: 1.3 }, "The foot leaves a lever of the length."],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeStageTrailHandspike.create({ ...OWN_LONG_TOOL_INPUTS.trailHandspike, ...change }),
        reason,
      );
  });

  test("sizes the stop, strap and ring from a custom build", (): void => {
    const { reader } = prepareStationery(
      AutoMovieArchetypeStageTrailHandspike.create(
        {
          ...OWN_LONG_TOOL_INPUTS.trailHandspike,
          build: { stop: 0.016, strap: 0.05, ring: 0.035, bar: 0.006 },
        },
        1,
      ),
    );
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["stop"]).size - 0.016) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["strap"]).size - 0.05) <= 1e-9);
  });
});
