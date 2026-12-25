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
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";

describe("AutoMovieArchetypeStageSpongeRammer", (): void => {
  test("shares the sponge and rammer's weight among positive part masses under its scene id", (): void => {
    const rammer = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageSpongeRammer.create({ ...LONG_TOOL_INPUTS.spongeRammer, id: "battery/rammer" }, 1))).model;
    const parts: [string, number][] = Object.entries(rammer.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - rammer.properties!.mass) <= 1e-12, `${whole} is not ${rammer.properties!.mass}`);
    assert.equal(rammer.id, "battery/rammer");
  });

  test("stacks a necked rammer head, the staff and a woollen sponge of the stated sizes", (): void => {
    for (const params of [{}, OWN_LONG_TOOL_INPUTS.spongeRammer]) {
      const { model, reader } = prepareStationery(
        AutoMovieArchetypeStageSpongeRammer.create(params, 1),
      );
      const size = model.dimensions;
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
      same(archetypeExtent(reader, "y", ["rammer", "neck"]).size, size.rammerLength!, "the rammer head");
      same(archetypeExtent(reader, "x", ["rammer"]).size, size.rammerDiameter!, "its body");
      same(archetypeExtent(reader, "x", ["neck"]).size, size.neckDiameter!, "its neck");
      same(archetypeExtent(reader, "x", ["staff"]).size, size.shaftDiameter!, "the staff");
      same(archetypeExtent(reader, "y", ["sponge"]).size, size.spongeLength!, "the sponge");
      same(archetypeExtent(reader, "x", ["sponge"]).size, size.spongeDiameter! + 2 * size.loops!, "its loops");
      same(model.masses.sponge!, size.woolMass!, "the wool");
      same(archetypeExtent(reader, "y").size, size.length!, "the length");
      same(stationerySite(model, "rammer").frame.translation.y, 0, "the rammer works at the foot");
      same(stationerySite(model, "sponge").frame.translation.y, size.length!, "the sponge at the top");
    }
  });

  test("reports heads that leave no staff and a neck thicker than its head", (): void => {
    for (const [change, reason] of [
      [{ spongeLength: 1.5 }, "The two heads leave a staff of the length."],
      [{ neckDiameter: 0.08 }, "The rammer head has a neck."],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeStageSpongeRammer.create({ ...OWN_LONG_TOOL_INPUTS.spongeRammer, ...change }),
        reason,
      );
  });

  test("divides the rammer head and its neck by build.neck", (): void => {
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeStageSpongeRammer.create(
        { ...OWN_LONG_TOOL_INPUTS.spongeRammer, build: { neck: 0.45 } },
        1,
      ),
    );
    const rammerLength = model.dimensions.rammerLength!;
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["neck"]).size - 0.45 * rammerLength) <= 1e-9,
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["rammer"]).size - 0.55 * rammerLength) <= 1e-9,
    );
  });
});
